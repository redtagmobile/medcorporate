import { useState, useEffect, useCallback } from "react";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Service } from "@/entities/Service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserCheck, Search, Building2, Phone, Mail, Stethoscope, Clock, CheckCircle, XCircle, MapPin } from "lucide-react";
import TablePagination from "../components/ui/TablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ProfAddress = {
  city?: string;
  street?: string;
  number?: string;
  neighborhood?: string;
  state?: string;
};
type ClinicListRow = { id: string; name?: string; nickname?: string };
type ServiceListRow = {
  id: string;
  name?: string;
  clinic_id?: string;
  price?: number;
  duration_minutes?: number;
  professionals?: string[];
};
type ProfessionalApiRow = {
  id: string;
  full_name?: string;
  specialty?: string;
  crm?: string;
  email?: string;
  phone?: string;
  status?: string;
  registration_status?: string;
  user_category?: string;
  clinic_ids?: string[];
  clinic_id?: string;
  photo_url?: string;
  conselho_profissional?: string;
  address?: ProfAddress;
  created_date?: string;
  cpf?: string;
  last_login?: string;
};
type EnrichedProfessionalRow = ProfessionalApiRow & {
  clinic_name?: string;
  clinic_names_list?: string[] | undefined;
};

export default function AdminProfissionais() {
  const [professionals, setProfessionals] = useState<EnrichedProfessionalRow[]>([]);
  const [filteredProfessionals, setFilteredProfessionals] = useState<EnrichedProfessionalRow[]>([]);
  const [clinics, setClinics] = useState<ClinicListRow[]>([]);
  const [services, setServices] = useState<ServiceListRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [clinicFilter, setClinicFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedProfessional, setSelectedProfessional] = useState<EnrichedProfessionalRow | null>(null);
  const [showProfessionalModal, setShowProfessionalModal] = useState(false);
  
  // Formulário
  const [activeTab, setActiveTab] = useState("ativos");
  const [pendingProfessionals, setPendingProfessionals] = useState<ProfessionalApiRow[]>([]);

  // Verifica se é Super Admin
  const isSuperAdmin = sessionStorage.getItem('super_admin_authenticated') === 'true';

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [professionalsData, clinicsData, servicesData] = await Promise.all([
        Professional.list("-created_date", 2000),
        Clinic.list("-created_date", 1000),
        Service.list("-created_date", 5000)
      ]);

      // Enriquece os profissionais com dados das clínicas
      const enrichedProfessionals = (professionalsData as ProfessionalApiRow[]).map((professional) => {
        // Suporta tanto clinic_ids (array) quanto clinic_id (string) para retrocompatibilidade
        let clinicIds: string[] = professional.clinic_ids || [];
        if (!Array.isArray(clinicIds) && professional.clinic_id) {
          clinicIds = [professional.clinic_id];
        }

        const professionalClinics = (clinicsData as ClinicListRow[]).filter((c) => clinicIds.includes(c.id));

        let clinic_name = "Clínica não encontrada";
        if (professionalClinics.length > 1) {
          clinic_name = `${professionalClinics.length} clínicas`;
        } else if (professionalClinics.length === 1) {
          clinic_name =
            professionalClinics[0].nickname ||
            professionalClinics[0].name ||
            "Clínica não encontrada";
        }

        return {
          ...professional,
          clinic_name,
          clinic_names_list: professionalClinics
            .map((c) => c.nickname || c.name)
            .filter((n): n is string => typeof n === "string" && n.length > 0),
        };
      });

      const pending = (professionalsData as ProfessionalApiRow[]).filter(
        (p) => p.registration_status === "pendente" && p.user_category !== "profissional_recepcao"
      );
      setPendingProfessionals(pending);
      setProfessionals(
        enrichedProfessionals.filter(
          (p) => p.registration_status !== "pendente" && p.user_category !== "profissional_recepcao"
        )
      );
      setClinics(clinicsData as ClinicListRow[]);
      setServices(servicesData as ServiceListRow[]);
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const filterProfessionals = useCallback(() => {
    let filtered = [...professionals];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((professional) =>
        professional.full_name?.toLowerCase().includes(term) ||
        professional.specialty?.toLowerCase().includes(term) ||
        professional.crm?.toLowerCase().includes(term) ||
        professional.email?.toLowerCase().includes(term) ||
        professional.phone?.includes(searchTerm) ||
        professional.clinic_name?.toLowerCase().includes(term)
      );
    }

    if (clinicFilter !== "all") {
      filtered = filtered.filter((professional) => {
        // Suporta tanto clinic_ids (array) quanto clinic_id (string)
        if (Array.isArray(professional.clinic_ids)) {
          return professional.clinic_ids.includes(clinicFilter);
        }
        return professional.clinic_id === clinicFilter;
      });
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((professional) => professional.status === statusFilter);
    }

    setFilteredProfessionals(filtered);
    setCurrentPage(1);
  }, [professionals, searchTerm, clinicFilter, statusFilter]);

  useEffect(() => {
    filterProfessionals();
  }, [filterProfessionals]);

  const clearFilters = () => {
    setSearchTerm("");
    setClinicFilter("all");
    setStatusFilter("all");
  };



  const handleViewProfessional = (professional: EnrichedProfessionalRow) => {
    setSelectedProfessional(professional);
    setShowProfessionalModal(true);
  };

  const handleApprove = async (professional: ProfessionalApiRow) => {
    await Professional.update(professional.id, { registration_status: "aprovado", status: "ativo" });
    loadData();
  };

  const handleReject = async (professional: ProfessionalApiRow) => {
    const reason = window.prompt("Motivo da rejeição (opcional):");
    if (reason === null) return;
    await Professional.update(professional.id, { registration_status: "rejeitado", status: "inativo" });
    loadData();
  };

  const handleToggleStatus = async (professional: EnrichedProfessionalRow) => {
    const newStatus = professional.status === "ativo" ? "inativo" : "ativo";
    try {
      await Professional.update(professional.id, { status: newStatus });
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao alterar status:", error);
      const msg = error instanceof Error ? error.message : String(error);
      alert("Erro ao alterar status: " + msg);
    }
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "ativo": return "bg-green-100 text-green-800 border-green-200";
      case "inativo": return "bg-red-100 text-red-800 border-red-200";
      case "ferias": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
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
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Profissionais</h1>
            <p className="text-slate-600">Visualize todos os profissionais cadastrados nas clínicas</p>
          </div>

        </div>

        {/* Abas */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab("ativos")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === "ativos" ? "bg-[#007066] text-white" : "bg-white text-slate-600 border hover:bg-slate-50"}`}>
            Ativos/Inativos ({professionals.length})
          </button>
          <button onClick={() => {
             setActiveTab("pendentes");
             sessionStorage.setItem('professionals_badge_dismissed', 'true');
           }}
           className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors relative ${activeTab === "pendentes" ? "bg-amber-500 text-white" : "bg-white text-slate-600 border hover:bg-slate-50"}`}>
           Aguardando Aprovação
           {pendingProfessionals.length > 0 && (
             <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-0.5">{pendingProfessionals.length}</span>
           )}
          </button>
        </div>

        {/* Pendentes */}
        {activeTab === "pendentes" && (
          <div className="space-y-4 mb-8">
            {pendingProfessionals.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-slate-500">Nenhum cadastro pendente.</CardContent></Card>
            ) : pendingProfessionals.map((p) => (
              <Card key={p.id} className="shadow-lg border-l-4 border-amber-400">
                <CardContent className="p-5">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {p.photo_url
                        ? <img src={p.photo_url} alt={p.full_name} className="w-12 h-12 rounded-full object-cover" />
                        : <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center"><UserCheck className="w-6 h-6 text-amber-600" /></div>
                      }
                      <div className="space-y-1">
                        <p className="font-bold text-slate-900">{p.full_name}</p>
                        <p className="text-sm text-slate-600">{p.specialty} • {p.conselho_profissional}: {p.crm}</p>
                        <div className="flex gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</span>
                          <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{p.email}</span>
                        </div>
                        {p.address?.city && (
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />{p.address.street}, {p.address.number} – {p.address.neighborhood}, {p.address.city}/{p.address.state}
                          </p>
                        )}
                        <p className="text-xs text-amber-600 flex items-center gap-1"><Clock className="w-3 h-3" /> Cadastro realizado em {p.created_date ? new Date(p.created_date).toLocaleDateString("pt-BR") : "—"}</p>
                      </div>
                    </div>
                    {isSuperAdmin && (
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" onClick={() => handleApprove(p)} className="bg-green-600 hover:bg-green-700 text-white">
                          <CheckCircle className="w-4 h-4 mr-1" /> Aprovar
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleReject(p)} className="text-red-600 border-red-300 hover:bg-red-50">
                          <XCircle className="w-4 h-4 mr-1" /> Rejeitar
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Filtros e Tabela (apenas aba ativos) */}
        {activeTab === "ativos" && (
        <div>
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="search">Buscar</Label>
                <Input
                  id="search"
                  placeholder="Nome, especialidade, Nº do Título Profissional, email, telefone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Clínica</Label>
                <Select value={clinicFilter} onValueChange={setClinicFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Clínicas</SelectItem>
                    {clinics.map((clinic) => (
                      <SelectItem key={clinic.id} value={String(clinic.id)}>
                        {clinic.nickname || clinic.name}
                      </SelectItem>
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
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                    <SelectItem value="ferias">Férias</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <p className="text-sm text-slate-500">
                {filteredProfessionals.length} profissional(is) encontrado(s)
              </p>
              <Button variant="outline" onClick={clearFilters}>
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Profissionais */}
        <Card className="shadow-lg">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Clínica</TableHead>
                  <TableHead>Especialidade</TableHead>
                  <TableHead>Título Prof.</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProfessionals.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((professional) => (
                  <TableRow 
                    key={professional.id}
                    className="hover:bg-slate-50 cursor-pointer"
                    onClick={() => handleViewProfessional(professional)}
                  >
                    <TableCell className="font-medium">
                      {professional.full_name}
                    </TableCell>
                    <TableCell>
                      {professional.clinic_names_list && professional.clinic_names_list.length > 1 ? (
                        <div className="flex items-center gap-2">
                          <span>{professional.clinic_name}</span>
                          <div className="text-xs text-slate-500" title={professional.clinic_names_list.join(', ')}>
                            ({professional.clinic_names_list.join(', ')})
                          </div>
                        </div>
                      ) : (
                        professional.clinic_name
                      )}
                    </TableCell>
                    <TableCell>{professional.specialty || '-'}</TableCell>
                    <TableCell>{professional.crm || '-'}</TableCell>
                    <TableCell>{professional.phone || '-'}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(professional.status)}>
                        {professional.status === "ativo" ? "Ativo" : 
                         professional.status === "inativo" ? "Inativo" : "Férias"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                       <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                         {isSuperAdmin && (
                           <Button
                             variant="outline"
                             size="sm"
                             onClick={() => handleToggleStatus(professional)}
                             className={professional.status === "ativo" ? "text-red-600 border-red-300 hover:bg-red-50" : "text-green-600 border-green-300 hover:bg-green-50"}
                             title={professional.status === "ativo" ? "Desativar" : "Ativar"}
                           >
                             {professional.status === "ativo" ? "Desativar" : "Ativar"}
                           </Button>
                         )}
                       </div>
                     </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {filteredProfessionals.length === 0 && (
              <div className="text-center py-12">
                <UserCheck className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-600 mb-2">Nenhum profissional encontrado</h3>
                <p className="text-slate-500">Tente ajustar os filtros de busca</p>
              </div>
            )}
            <TablePagination total={filteredProfessionals.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </CardContent>
        </Card>
        </div>)}



        {/* Modal de Visualização do Profissional */}
        <Dialog open={showProfessionalModal} onOpenChange={setShowProfessionalModal}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#007066]" />
                Detalhes do Profissional
              </DialogTitle>
            </DialogHeader>
            {selectedProfessional && (
              <div className="space-y-6">
                {/* Identificação */}
                <div className="bg-gradient-to-r from-[#007066] to-[#005a52] text-white p-4 rounded-lg">
                  <h3 className="text-xl font-bold">{selectedProfessional.full_name}</h3>
                  <p className="text-emerald-100 text-sm">{selectedProfessional.specialty || "Especialidade não informada"}</p>
                  <p className="text-emerald-200 text-sm mt-1">Título Profissional: {selectedProfessional.crm}</p>
                </div>

                {/* Clínicas */}
                <div className="bg-slate-50 p-4 rounded-lg">
                  <p className="text-xs text-slate-500 flex items-center gap-1 mb-2">
                    <Building2 className="w-3 h-3" /> {(selectedProfessional.clinic_names_list?.length ?? 0) > 1 ? "Clínicas" : "Clínica"}
                  </p>
                  {selectedProfessional.clinic_names_list && selectedProfessional.clinic_names_list.length > 0 ? (
                    <div className="space-y-1">
                      {selectedProfessional.clinic_names_list.map((name: string, index: number) => (
                        <p key={index} className="font-medium text-slate-700">{name}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="font-medium text-slate-700">{selectedProfessional.clinic_name}</p>
                  )}
                </div>

                {/* Contatos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Telefone
                    </p>
                    <p className="font-medium text-slate-700">{selectedProfessional.phone || '-'}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Email
                    </p>
                    <p className="font-medium text-slate-700">{selectedProfessional.email || '-'}</p>
                  </div>
                </div>

                {/* Dados Pessoais */}
                {selectedProfessional.cpf && (
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">CPF</p>
                    <p className="font-medium text-slate-700">{selectedProfessional.cpf}</p>
                  </div>
                )}



                {/* Último Login */}
                {selectedProfessional.last_login && (
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Último Login</p>
                    <p className="font-medium text-slate-700">
                      {new Date(selectedProfessional.last_login).toLocaleString('pt-BR')}
                    </p>
                  </div>
                )}

                {/* Procedimentos Vinculados */}
                {services.filter((s) => s.professionals?.includes(selectedProfessional.id)).length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                      <Stethoscope className="w-4 h-4" /> Procedimentos Vinculados
                    </h4>
                    <div className="grid grid-cols-1 gap-2">
                      {services.filter((s) => s.professionals?.includes(selectedProfessional.id)).map((service) => {
                        const serviceClinic = clinics.find((c) => c.id === service.clinic_id);
                        return (
                          <div key={service.id} className="bg-white border border-slate-200 p-3 rounded-lg">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-slate-900">{service.name}</p>
                                <p className="text-xs text-slate-500 mt-1">
                                  {serviceClinic?.nickname || serviceClinic?.name || 'Clínica não encontrada'}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold text-[#007066]">
                                  R$ {service.price?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </p>
                                {service.duration_minutes && (
                                  <p className="text-xs text-slate-500">{service.duration_minutes} min</p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Status */}
                <div className="pt-4 border-t">
                  <Badge className={getStatusColor(selectedProfessional.status)}>
                    {selectedProfessional.status === "ativo" ? "Ativo" : 
                     selectedProfessional.status === "inativo" ? "Inativo" : "Férias"}
                  </Badge>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}