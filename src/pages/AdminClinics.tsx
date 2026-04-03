import { useState, useEffect, useCallback } from "react";
import { Clinic } from "@/entities/Clinic";
import { ClinicUser } from "@/entities/ClinicUser";
import { Service } from "@/entities/Service";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Building2, Plus, Search, Edit, PieChart, Eye, Phone, Mail, MapPin, Calendar, Globe, FileText, CreditCard, RefreshCcw, Stethoscope } from "lucide-react";
import TablePagination from "../components/ui/TablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

import ClinicForm, { type ClinicFormState } from "../components/admin/ClinicForm";

/** Campos da tabela clinics que no Postgres são date/timestamptz — "" quebra o insert/update */
const CLINIC_DB_DATE_KEYS = [
  "next_payment_date",
  "credentialing_date",
  "subscription_start_date",
  "subscription_end_date",
];

function sanitizeClinicDbDates(obj: Record<string, unknown>) {
  const out = { ...obj };
  for (const key of CLINIC_DB_DATE_KEYS) {
    const v = out[key];
    if (v === "" || v === undefined || (typeof v === "string" && !v.trim())) {
      out[key] = null;
    }
  }
  return out;
}

type ClinicAddressObj = { street?: string; number?: string; city?: string };
export type AdminClinicRow = {
  id: string;
  name?: string;
  nickname?: string;
  email?: string;
  cnpj?: string;
  phone?: string;
  phone2?: string;
  address?: string | ClinicAddressObj;
  address_complement?: string;
  notes?: string;
  status?: string;
  subscription_plan?: string;
  state_abbr?: string;
  state_name?: string;
  city?: string;
  credentialing_date?: string;
  admin_full_name?: string;
  admin_email?: string;
  instagram_url?: string;
  website_url?: string;
  contract_url?: string;
  documents_url?: string;
  subscription_status?: string;
  monthly_price?: number | null;
  billing_cycle?: string;
  subscription_start_date?: string;
  subscription_end_date?: string;
  next_payment_date?: string;
  payment_method?: string;
  auto_renewal?: boolean;
};
type ConvenioAprovadoRow = {
  id: string;
  clinica_id?: string;
  status?: string;
  nome_convenio?: string;
};
type ServiceCountSource = { clinic_id?: string };
type ClinicServiceRow = Record<string, unknown>;

export default function AdminClinics() {
  const [clinics, setClinics] = useState<AdminClinicRow[]>([]);
  const [filteredClinics, setFilteredClinics] = useState<AdminClinicRow[]>([]);
  const [convenios, setConvenios] = useState<ConvenioAprovadoRow[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [convenioFilter, setConvenioFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingClinic, setEditingClinic] = useState<AdminClinicRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClinic, setSelectedClinic] = useState<AdminClinicRow | null>(null);
  const [showClinicModal, setShowClinicModal] = useState(false);
  const [clinicServices, setClinicServices] = useState<ClinicServiceRow[]>([]);
  const [, setLoadingServices] = useState(false);
  const [servicesCounts, setServicesCounts] = useState<Record<string, number>>({});

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Verifica se é Super Admin ou Admin Viewer
  const isSuperAdmin = sessionStorage.getItem('super_admin_authenticated') === 'true';

  useEffect(() => {
    loadClinics();
  }, []);

  const [stateFilter, setStateFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");

  const filterClinics = useCallback(() => {
    let filtered = [...clinics];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((clinic) => {
        const addressStr = typeof clinic.address === 'string' ? clinic.address : 
          (clinic.address ? `${clinic.address.street || ''} ${clinic.address.number || ''} ${clinic.address.city || ''}` : '');
        return (
          clinic.name?.toLowerCase().includes(term) ||
          clinic.nickname?.toLowerCase().includes(term) ||
          clinic.email?.toLowerCase().includes(term) ||
          clinic.cnpj?.includes(searchTerm) ||
          clinic.phone?.includes(searchTerm) ||
          clinic.phone2?.includes(searchTerm) ||
          addressStr.toLowerCase().includes(term) ||
          clinic.address_complement?.toLowerCase().includes(term) ||
          clinic.notes?.toLowerCase().includes(term)
        );
      });
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((clinic) => clinic.status === statusFilter);
    }

    if (planFilter !== "all") {
      filtered = filtered.filter((clinic) => clinic.subscription_plan === planFilter);
    }

    if (stateFilter !== "all") {
      filtered = filtered.filter((clinic) => clinic.state_abbr === stateFilter);
    }

    if (cityFilter !== "all") {
      filtered = filtered.filter((clinic) => clinic.city === cityFilter);
    }

    if (convenioFilter !== "all") {
      if (convenioFilter === "nenhum") {
        // Filtra clínicas que não têm convênio aprovado
        const clinicsWithConvenio = convenios.map((c) => c.clinica_id);
        filtered = filtered.filter((clinic) => !clinicsWithConvenio.includes(clinic.id));
      } else {
        // Filtra a clínica do convênio selecionado
        const convenio = convenios.find((c) => c.id === convenioFilter);
        if (convenio) {
          filtered = filtered.filter((clinic) => clinic.id === convenio.clinica_id);
        }
      }
    }

    setFilteredClinics(filtered);
    setCurrentPage(1);
  }, [clinics, searchTerm, statusFilter, planFilter, stateFilter, cityFilter, convenioFilter, convenios]);

  useEffect(() => {
    filterClinics();
  }, [filterClinics]); // Now depends on the memoized filterClinics function

  const loadClinics = async () => {
    try {
      const [clinicsData, servicesData, conveniosData] = await Promise.all([
        Clinic.list("-created_date", 2000),
        Service.list("-created_date", 5000),
        ConvenioEmpresa.list("-created_date", 1000)
      ]);
      
      // Conta procedimentos por clínica
      const counts: Record<string, number> = {};
      (servicesData as ServiceCountSource[]).forEach((service) => {
        if (service.clinic_id) {
          counts[service.clinic_id] = (counts[service.clinic_id] || 0) + 1;
        }
      });
      
      setClinics(clinicsData as AdminClinicRow[]);
      setServicesCounts(counts);
      setConvenios(
        (conveniosData as ConvenioAprovadoRow[]).filter((c) => c.status === "aprovado")
      );
    } catch (error: unknown) {
      console.error("Erro ao carregar clínicas:", error);
    }
    setLoading(false);
  };

  const handleSaveClinic = async (clinicData: ClinicFormState) => {
    console.log("Tentando salvar clínica com os dados:", clinicData);

    // Create a mutable copy to process
    const processedData = { ...clinicData } as Record<string, unknown>;

    // Sanitize monthly_price: convert empty string or invalid value to null
    const mpRaw = processedData.monthly_price;
    const mpStr = mpRaw === null || mpRaw === undefined ? "" : String(mpRaw);
    if (mpStr === "" || Number.isNaN(parseFloat(mpStr))) {
      processedData.monthly_price = null;
    } else {
      processedData.monthly_price = parseFloat(mpStr);
    }

    Object.assign(processedData, sanitizeClinicDbDates(processedData));

    try {
      if (editingClinic) {
        const clinicUpdateData = { ...processedData } as Record<string, unknown>;
        const new_admin_email = clinicUpdateData.new_admin_email;
        const new_admin_password = clinicUpdateData.new_admin_password;
        delete clinicUpdateData.new_admin_email;
        delete clinicUpdateData.new_admin_password;
        delete clinicUpdateData.admin_full_name;
        delete clinicUpdateData.admin_password;
        delete clinicUpdateData.admin_email;

        await Clinic.update(editingClinic.id, clinicUpdateData);
        console.log("Dados principais da clínica atualizados.");

        // 2. Check if admin credentials need updating
        if (new_admin_email || new_admin_password) {
          console.log("Atualização de credenciais de admin solicitada.");

          const clinicAdmins = await ClinicUser.filter({ clinic_id: editingClinic.id, role: 'admin' });

          if (clinicAdmins.length > 0) {
            const adminUser = clinicAdmins[0];
            const adminUpdatePayload: Record<string, unknown> = {};
            const clinicReferenceUpdatePayload: Record<string, unknown> = {};

            if (new_admin_email) {
              adminUpdatePayload.email = new_admin_email;
              clinicReferenceUpdatePayload.admin_email = new_admin_email;
              console.log(`Atualizando email do admin para: ${new_admin_email}`);
            }
            if (new_admin_password) {
              adminUpdatePayload.password = new_admin_password;
              console.log("Atualizando senha do admin.");
            }

            // Update the ClinicUser entity
            if (Object.keys(adminUpdatePayload).length > 0) {
              await ClinicUser.update(adminUser.id, adminUpdatePayload);
              console.log("Usuário da Clínica (ClinicUser) atualizado.");
            }

            // If email changed, update the reference in the Clinic entity
            if (clinicReferenceUpdatePayload.admin_email) {
              await Clinic.update(editingClinic.id, clinicReferenceUpdatePayload);
              console.log("Referência de email do admin na Clínica atualizada.");
            }

          } else {
            console.warn("Nenhum usuário administrador encontrado para esta clínica para atualizar credenciais.");
            alert("Aviso: Nenhum usuário administrador foi encontrado para esta clínica. A senha e o email não foram alterados.");
          }
        }
      } else {
        const newClinicData = { ...processedData } as Record<string, unknown>;
        const admin_email = newClinicData.admin_email;
        const admin_full_name = newClinicData.admin_full_name;
        const admin_password = newClinicData.admin_password;
        delete newClinicData.admin_email;
        delete newClinicData.admin_full_name;
        delete newClinicData.admin_password;
        delete newClinicData.new_admin_email;
        delete newClinicData.new_admin_password;

        if (!admin_email || !admin_full_name || !admin_password) {
          console.error("Dados do administrador estão faltando. Abortando.");
          alert("Erro: É necessário preencher Nome, Email e Senha do administrador da clínica.");
          return;
        }

        console.log("Dados para nova clínica:", newClinicData);
        const newClinic = await Clinic.create(newClinicData);
        console.log("Clínica criada com sucesso:", newClinic);
        
        // Cria o usuário administrador da clínica
        console.log("Tentando criar usuário da clínica com:", { admin_email, admin_full_name });
        const newUserPayload = {
          clinic_id: newClinic.id,
          email: admin_email,
          password: admin_password,
          full_name: admin_full_name,
          role: "admin",
          status: "active"
        };
        const newClinicUser = await ClinicUser.create(newUserPayload);
        console.log("Usuário da clínica criado com sucesso:", newClinicUser);

        // Atualiza a clínica com os dados do admin para referência
        await Clinic.update(newClinic.id, {
          admin_email: admin_email,
          admin_full_name: admin_full_name
        });
        console.log("Clínica atualizada com dados do admin.");
      }
      
      setShowForm(false);
      setEditingClinic(null);
      loadClinics();
    } catch (error: unknown) {
      console.error("ERRO GERAL AO SALVAR CLÍNICA:", error);
      const msg = error instanceof Error ? error.message : String(error);
      alert(`Ocorreu um erro ao salvar a clínica: ${msg}. Verifique o console para mais detalhes.`);
    }
  };

  const handleEditClinic = (clinic: AdminClinicRow) => {
    setEditingClinic(clinic);
    setShowForm(true);
  };

  const handleViewClinic = async (clinic: AdminClinicRow) => {
    setSelectedClinic(clinic);
    setShowClinicModal(true);
    setLoadingServices(true);
    try {
      const services = await Service.filter({ clinic_id: clinic.id });
      setClinicServices(services as ClinicServiceRow[]);
    } catch (error: unknown) {
      console.error("Erro ao carregar procedimentos:", error);
      setClinicServices([]);
    }
    setLoadingServices(false);
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 border-green-200";
      case "inactive": return "bg-red-100 text-red-800 border-red-200";
      case "suspended": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPlanColor = (plan: string | undefined) => {
    switch (plan) {
      case "basic": return "bg-blue-100 text-blue-800 border-blue-200";
      case "premium": return "bg-purple-100 text-purple-800 border-purple-200";
      case "enterprise": return "bg-orange-100 text-orange-800 border-orange-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // Dados para o gráfico de pizza por estados
  const getStateChartData = () => {
    const stateCounts: Record<string, number> = {};
    clinics.forEach((clinic) => {
      const state = clinic.state_abbr || "Não informado";
      stateCounts[state] = (stateCounts[state] || 0) + 1;
    });
    
    return Object.entries(stateCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  };

  const CHART_COLORS = [
    "#007066", "#0088FE", "#00C49F", "#FFBB28", "#FF8042", 
    "#8884d8", "#82ca9d", "#ffc658", "#ff7c43", "#a4de6c",
    "#d0ed57", "#8dd1e1", "#83a6ed", "#8884d8", "#fa8072"
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Gerenciar Clínicas
            </h1>
            <p className="text-slate-600">
              Cadastre e gerencie todas as clínicas do sistema
            </p>
          </div>
          <div className="flex gap-2">
                            {isSuperAdmin && (
              <Button
                onClick={() => {
                  setEditingClinic(null);
                  setShowForm(true);
                }}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Nova Clínica
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="search">Buscar</Label>
                <Input
                  id="search"
                  placeholder="Razão social, apelido, CNPJ, telefone, endereço, obs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Convênio</Label>
                <Select value={convenioFilter} onValueChange={setConvenioFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="nenhum">Nenhum</SelectItem>
                    {clinics.length > 0 && convenios.map(convenio => (
                      <SelectItem key={convenio.id} value={convenio.id}>
                        {convenio.nome_convenio}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                                    <Label>Estado</Label>
                                    <Select value={stateFilter} onValueChange={(value) => {
                                      setStateFilter(value);
                                      setCityFilter("all");
                                    }}>
                                      <SelectTrigger className="mt-1">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="all">Todos</SelectItem>
                                        <SelectItem value="AC">AC</SelectItem>
                                        <SelectItem value="AL">AL</SelectItem>
                                        <SelectItem value="AP">AP</SelectItem>
                                        <SelectItem value="AM">AM</SelectItem>
                                        <SelectItem value="BA">BA</SelectItem>
                                        <SelectItem value="CE">CE</SelectItem>
                                        <SelectItem value="DF">DF</SelectItem>
                                        <SelectItem value="ES">ES</SelectItem>
                                        <SelectItem value="GO">GO</SelectItem>
                                        <SelectItem value="MA">MA</SelectItem>
                                        <SelectItem value="MT">MT</SelectItem>
                                        <SelectItem value="MS">MS</SelectItem>
                                        <SelectItem value="MG">MG</SelectItem>
                                        <SelectItem value="PA">PA</SelectItem>
                                        <SelectItem value="PB">PB</SelectItem>
                                        <SelectItem value="PR">PR</SelectItem>
                                        <SelectItem value="PE">PE</SelectItem>
                                        <SelectItem value="PI">PI</SelectItem>
                                        <SelectItem value="RJ">RJ</SelectItem>
                                        <SelectItem value="RN">RN</SelectItem>
                                        <SelectItem value="RS">RS</SelectItem>
                                        <SelectItem value="RO">RO</SelectItem>
                                        <SelectItem value="RR">RR</SelectItem>
                                        <SelectItem value="SC">SC</SelectItem>
                                        <SelectItem value="SP">SP</SelectItem>
                                        <SelectItem value="SE">SE</SelectItem>
                                        <SelectItem value="TO">TO</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div>
                                    <Label>Cidade</Label>
                                    <Select value={cityFilter} onValueChange={setCityFilter}>
                                      <SelectTrigger className="mt-1">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="all">Todas</SelectItem>
                                        {[...new Set(
                                          clinics
                                            .filter((c) => stateFilter === "all" || c.state_abbr === stateFilter)
                                            .map((c) => c.city)
                                            .filter((city): city is string => typeof city === "string" && city.length > 0)
                                        )].sort().map((city) => (
                                          <SelectItem key={city} value={city}>{city}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
              <div>
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="active">Ativa</SelectItem>
                    <SelectItem value="inactive">Inativa</SelectItem>
                    <SelectItem value="suspended">Suspensa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Plano</Label>
                <Select value={planFilter} onValueChange={setPlanFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="basic">Básico</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setPlanFilter("all");
                  setStateFilter("all");
                  setCityFilter("all");
                  setConvenioFilter("all");
                }}
              >
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* State Report Chart */}
          <Card className="mb-8 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="w-5 h-5" />
                Distribuição de Clínicas por Estado
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={getStateChartData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {getStateChartData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} clínica(s)`, 'Quantidade']} />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-700 mb-4">Detalhamento por Estado</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {getStateChartData().map((item, index) => (
                      <div key={item.name} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-4 h-4 rounded-full" 
                            style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                          />
                          <span className="font-medium text-slate-700">{item.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-slate-900">{item.value}</span>
                          <span className="text-slate-500 ml-2">
                            ({((item.value / clinics.length) * 100).toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex justify-between text-sm font-semibold">
                      <span className="text-slate-700">Total de Clínicas:</span>
                      <span className="text-[#007066]">{clinics.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

        {/* Clinics Table */}
        <Card className="shadow-lg">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Data Credenciamento</TableHead>
                  <TableHead className="text-center">Procedimentos</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClinics.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((clinic) => {
                                      return (
                    <TableRow 
                      key={clinic.id} 
                      className="cursor-pointer hover:bg-slate-50"
                      onClick={() => handleViewClinic(clinic)}
                    >
                      <TableCell className="font-medium">
                        {clinic.nickname || clinic.name}
                      </TableCell>
                      <TableCell>{clinic.city || '-'}</TableCell>
                      <TableCell>{clinic.state_abbr || '-'}</TableCell>
                      <TableCell>
                                                  {clinic.credentialing_date 
                                                    ? new Date(clinic.credentialing_date + 'T00:00:00').toLocaleDateString('pt-BR')
                                                    : '-'
                                                  }
                                                </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#007066] text-white text-xs font-semibold">
                          {servicesCounts[clinic.id] || 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewClinic(clinic)}
                            className="hover:bg-blue-50"
                            title="Visualizar"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {isSuperAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditClinic(clinic)}
                              className="hover:bg-blue-50"
                              title="Editar"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {filteredClinics.length === 0 && (
              <div className="text-center py-12">
                <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-600 mb-2">Nenhuma clínica encontrada</h3>
                <p className="text-slate-500">{searchTerm || statusFilter !== "all" || planFilter !== "all" ? "Tente ajustar os filtros de busca" : "Comece cadastrando sua primeira clínica"}</p>
              </div>
            )}
            <TablePagination total={filteredClinics.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </CardContent>
        </Card>

        {/* Clinic View Dialog */}
        <Dialog open={showClinicModal} onOpenChange={setShowClinicModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#007066]" />
                Informações da Clínica
              </DialogTitle>
            </DialogHeader>
            {selectedClinic && (
              <div className="space-y-6">
                {/* Identificação */}
                <div className="bg-gradient-to-r from-[#007066] to-[#005a52] text-white p-4 rounded-lg">
                  <h3 className="text-xl font-bold">{selectedClinic.name}</h3>
                  {selectedClinic.nickname && (
                    <p className="text-emerald-100 text-sm mt-1">{selectedClinic.nickname}</p>
                  )}
                  <p className="text-emerald-200 text-sm mt-2">CNPJ: {selectedClinic.cnpj}</p>
                </div>

                {/* Contatos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                      <Phone className="w-4 h-4" /> Contatos
                    </h4>
                    <div className="space-y-2 text-sm">
                      {selectedClinic.phone && (
                        <p className="text-slate-600">Tel 1: {selectedClinic.phone}</p>
                      )}
                      {selectedClinic.phone2 && (
                        <p className="text-slate-600">Tel 2: {selectedClinic.phone2}</p>
                      )}
                      {selectedClinic.email && (
                        <p className="text-slate-600 flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {selectedClinic.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                      <MapPin className="w-4 h-4" /> Localização
                    </h4>
                    <div className="space-y-2 text-sm">
                      {selectedClinic.address && (
                        <p className="text-slate-600">
                          {typeof selectedClinic.address === 'string' 
                            ? selectedClinic.address 
                            : `${selectedClinic.address.street || ''} ${selectedClinic.address.number || ''}`}
                        </p>
                      )}
                      {selectedClinic.address_complement && (
                        <p className="text-slate-600">{selectedClinic.address_complement}</p>
                      )}
                      {selectedClinic.state_abbr && (
                        <p className="text-slate-600">{selectedClinic.state_name} ({selectedClinic.state_abbr})</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Credenciamento e Admin */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedClinic.credentialing_date && (
                                            <div className="bg-slate-50 p-3 rounded-lg">
                                              <p className="text-xs text-slate-500 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" /> Data de Credenciamento
                                              </p>
                                              <p className="font-medium text-slate-700">
                                                {new Date(selectedClinic.credentialing_date + 'T00:00:00').toLocaleDateString('pt-BR')}
                                              </p>
                                            </div>
                                          )}
                  {selectedClinic.admin_full_name && (
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Administrador</p>
                      <p className="font-medium text-slate-700">{selectedClinic.admin_full_name}</p>
                      {selectedClinic.admin_email && (
                        <p className="text-xs text-slate-500">{selectedClinic.admin_email}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Links */}
                {(selectedClinic.instagram_url || selectedClinic.website_url || selectedClinic.contract_url || selectedClinic.documents_url) && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                      <Globe className="w-4 h-4" /> Links
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedClinic.instagram_url && (
                        <a href={selectedClinic.instagram_url} target="_blank" rel="noopener noreferrer" 
                           className="text-sm bg-pink-100 text-pink-700 px-3 py-1 rounded-full hover:bg-pink-200">
                          Instagram
                        </a>
                      )}
                      {selectedClinic.website_url && (
                        <a href={selectedClinic.website_url} target="_blank" rel="noopener noreferrer"
                           className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full hover:bg-blue-200">
                          Site
                        </a>
                      )}
                      {selectedClinic.contract_url && (
                        <a href={selectedClinic.contract_url} target="_blank" rel="noopener noreferrer"
                           className="text-sm bg-orange-100 text-orange-700 px-3 py-1 rounded-full hover:bg-orange-200">
                          Contrato
                        </a>
                      )}
                      {selectedClinic.documents_url && (
                        <a href={selectedClinic.documents_url} target="_blank" rel="noopener noreferrer"
                           className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded-full hover:bg-green-200">
                          Documentos
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Procedimentos */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                    <Stethoscope className="w-4 h-4" /> Procedimentos
                  </h4>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-sm text-slate-600">
                      Total de procedimentos cadastrados: <span className="font-bold text-[#007066]">{clinicServices.length}</span>
                    </p>
                  </div>
                </div>

                {/* Assinatura */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                    <CreditCard className="w-4 h-4" /> Informações da Assinatura
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Plano</p>
                      <p className="font-medium text-slate-700">
                        {selectedClinic.subscription_plan === "basic" ? "Básico" :
                         selectedClinic.subscription_plan === "premium" ? "Premium" : 
                         selectedClinic.subscription_plan === "enterprise" ? "Enterprise" : "Não definido"}
                      </p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Status da Assinatura</p>
                      <p className={`font-medium ${
                        selectedClinic.subscription_status === "ativo" ? "text-green-600" :
                        selectedClinic.subscription_status === "vencido" ? "text-red-600" :
                        selectedClinic.subscription_status === "suspenso" ? "text-yellow-600" :
                        "text-slate-700"
                      }`}>
                        {selectedClinic.subscription_status === "ativo" ? "Ativo" :
                         selectedClinic.subscription_status === "vencido" ? "Vencido" :
                         selectedClinic.subscription_status === "suspenso" ? "Suspenso" :
                         selectedClinic.subscription_status === "cancelado" ? "Cancelado" : "Não definido"}
                      </p>
                    </div>
                    {selectedClinic.monthly_price !== null && selectedClinic.monthly_price !== undefined && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Valor Mensal</p>
                        <p className="font-medium text-slate-700">
                          R$ {selectedClinic.monthly_price?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    )}
                    {selectedClinic.billing_cycle && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Ciclo de Cobrança</p>
                        <p className="font-medium text-slate-700 capitalize">{selectedClinic.billing_cycle}</p>
                      </div>
                    )}
                    {selectedClinic.subscription_start_date && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Início da Assinatura</p>
                        <p className="font-medium text-slate-700">
                          {new Date(selectedClinic.subscription_start_date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedClinic.subscription_end_date && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Vencimento da Assinatura</p>
                        <p className="font-medium text-slate-700">
                          {new Date(selectedClinic.subscription_end_date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedClinic.next_payment_date && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Próximo Pagamento</p>
                        <p className="font-medium text-slate-700">
                          {new Date(selectedClinic.next_payment_date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedClinic.payment_method && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Método de Pagamento</p>
                        <p className="font-medium text-slate-700 capitalize">{selectedClinic.payment_method}</p>
                      </div>
                    )}
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <RefreshCcw className="w-3 h-3" /> Renovação Automática
                      </p>
                      <p className="font-medium text-slate-700">
                        {selectedClinic.auto_renewal ? "Sim" : "Não"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Observações */}
                                      {selectedClinic.notes && (
                                        <div className="space-y-2">
                                          <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                                            <FileText className="w-4 h-4" /> Observações
                                          </h4>
                                          <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg whitespace-pre-line">
                                            {selectedClinic.notes}
                                          </p>
                                        </div>
                                      )}

                {/* Status e Plano */}
                  <div className="flex gap-2 pt-4 border-t">
                    <Badge className={getStatusColor(selectedClinic.status)}>
                      {selectedClinic.status === "active" ? "Ativa" : 
                       selectedClinic.status === "inactive" ? "Inativa" : "Suspensa"}
                    </Badge>
                    <Badge className={getPlanColor(selectedClinic.subscription_plan)}>
                      {selectedClinic.subscription_plan === "basic" ? "Básico" :
                       selectedClinic.subscription_plan === "premium" ? "Premium" : "Enterprise"}
                    </Badge>
                  </div>
                </div>
                )}
                </DialogContent>
                </Dialog>

        {/* Clinic Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingClinic ? "Editar Clínica" : "Nova Clínica"}
              </DialogTitle>
            </DialogHeader>
            <ClinicForm
              clinic={editingClinic as Partial<ClinicFormState> & { id?: string }}
              onSave={handleSaveClinic}
              onCancel={() => {
                setShowForm(false);
                setEditingClinic(null);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}