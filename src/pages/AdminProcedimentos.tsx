import { useState, useEffect, useCallback } from "react";
import { Service } from "@/entities/Service";
import { Clinic } from "@/entities/Clinic";
import { Professional } from "@/entities/Professional";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ConvenioServico } from "@/entities/ConvenioServico";
import { ServicoVinculado } from "@/entities/ServicoVinculado";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Stethoscope, Search, Building2, Eye, Phone, Mail, MapPin, Calendar, Globe, FileText, Plus, Edit, Trash2 } from "lucide-react";
import TablePagination from "../components/ui/TablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


import ServiceForm from "../components/clinic/ServiceForm";
import type {
  ServiceFormSavePayload,
  ServiceCreateRowPayload,
  ServiceForEdit,
} from "../components/clinic/ServiceForm";
import ServiceConveniosModal from "../components/clinic/ServiceConveniosModal";
import type { AdminClinicRow } from "./AdminClinics";

type AdminProcProfessionalRow = {
  id: string;
  full_name?: string;
  status?: string;
  clinic_ids?: string[];
  clinic_id?: string;
};
type ConvenioAprovadoRow = { id: string; status?: string; nome_convenio?: string; clinica_id?: string };
type ConvenioServicoRow = { service_id?: string; convenio_id?: string };
type ServicoVinculadoRow = { id: string; id_origem?: string; id_destino?: string };
type ApiServiceRow = {
  id: string;
  name?: string;
  clinic_id?: string;
  specialty?: string;
  classe?: string;
  categoria?: string;
  obs?: string;
  status?: string;
  professionals?: string[];
  price?: number;
  price_med_corporate?: number;
  valor_total?: number;
  valor_clinica?: number;
  valor_prestador?: number;
  duration_minutes?: number;
};
type EnrichedAdminService = ApiServiceRow & {
  clinic_name: string;
  professional_names: string[];
};

export default function AdminProcedimentos() {
  const [services, setServices] = useState<EnrichedAdminService[]>([]);
  const [filteredServices, setFilteredServices] = useState<EnrichedAdminService[]>([]);
  const [clinics, setClinics] = useState<AdminClinicRow[]>([]);
  const [professionals, setProfessionals] = useState<AdminProcProfessionalRow[]>([]);
  const [convenios, setConvenios] = useState<ConvenioAprovadoRow[]>([]);
  const [convenioServicos, setConvenioServicos] = useState<ConvenioServicoRow[]>([]);
  const [servicosVinculados, setServicosVinculados] = useState<ServicoVinculadoRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [nameFilter, setNameFilter] = useState("");
  const [convenioFilter, setConvenioFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [clinicFilter, setClinicFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [classeFilter, setClasseFilter] = useState("");
  const [obsFilter, setObsFilter] = useState("");
  const [selectedClinic, setSelectedClinic] = useState<AdminClinicRow | null>(null);
  const [showClinicModal, setShowClinicModal] = useState(false);
  const [selectedService, setSelectedService] = useState<EnrichedAdminService | null>(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  
  // Formulário
  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState<EnrichedAdminService | null>(null);
  const [selectedClinicForForm, setSelectedClinicForForm] = useState("");

  // Modal de Convênios
  const [showConveniosModal, setShowConveniosModal] = useState(false);
  const [serviceForConvenios, setServiceForConvenios] = useState<EnrichedAdminService | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Verifica se é Super Admin
  const isSuperAdmin = sessionStorage.getItem('super_admin_authenticated') === 'true';

  // Extrair cidades únicas por estado
  const getCitiesByState = useCallback(() => {
    const byState: Record<string, string[]> = {};
    clinics.forEach((clinic) => {
      const state = clinic.state_abbr;
      const city = clinic.city;
      if (!state || !city) return;
      if (!byState[state]) byState[state] = [];
      if (!byState[state].includes(city)) byState[state].push(city);
    });
    Object.keys(byState).forEach((state) => {
      byState[state].sort();
    });
    return byState;
  }, [clinics]);

  const [citiesByState, setCitiesByState] = useState<Record<string, string[]>>({});

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setCitiesByState(getCitiesByState());
  }, [getCitiesByState]);

  const loadData = async () => {
    try {
      const [servicesData, clinicsData, professionalsData, conveniosData, convenioServicosData, servicosVinculadosData] = await Promise.all([
        Service.list("-created_date", 5000),
        Clinic.list("-created_date", 1000),
        Professional.list("-created_date", 2000),
        ConvenioEmpresa.list("-created_date", 1000),
        ConvenioServico.list("-created_date", 5000),
        ServicoVinculado.list("-created_date", 5000)
      ]);

      // Enriquece os serviços com dados da clínica e profissionais
      const enrichedServices = (servicesData as ApiServiceRow[]).map((service) => {
        const clinic = (clinicsData as AdminClinicRow[]).find((c) => c.id === service.clinic_id);
        const profIds = service.professionals;
        const serviceProfessionals = profIds?.length
          ? (professionalsData as AdminProcProfessionalRow[]).filter((p) => profIds.includes(p.id))
          : [];
        
        return {
          ...service,
          clinic_name: clinic?.name || clinic?.nickname || "Clínica não encontrada",
          professional_names: serviceProfessionals.map((p) => p.full_name).filter((n): n is string => !!n),
        };
      });

      setServices(enrichedServices);
      setClinics(clinicsData as AdminClinicRow[]);
      setProfessionals(professionalsData as AdminProcProfessionalRow[]);
      setConvenios((conveniosData as ConvenioAprovadoRow[]).filter((c) => c.status === "aprovado"));
      setConvenioServicos(convenioServicosData as ConvenioServicoRow[]);
      setServicosVinculados((servicosVinculadosData || []) as ServicoVinculadoRow[]);
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const filterServices = useCallback(() => {
    let filtered = [...services];

    if (nameFilter) {
      filtered = filtered.filter((s) => s.name?.toLowerCase().includes(nameFilter.toLowerCase()));
    }
    if (specialtyFilter) {
      filtered = filtered.filter((s) => s.specialty?.toLowerCase().includes(specialtyFilter.toLowerCase()));
    }
    if (classeFilter) {
      filtered = filtered.filter((s) => s.classe?.toLowerCase().includes(classeFilter.toLowerCase()));
    }
    if (obsFilter) {
      filtered = filtered.filter((s) => s.obs?.toLowerCase().includes(obsFilter.toLowerCase()));
    }

    if (clinicFilter !== "all") {
      filtered = filtered.filter((service) => service.clinic_id === clinicFilter);
    }

    if (stateFilter !== "all") {
      filtered = filtered.filter((service) => {
        const clinic = clinics.find((c) => c.id === service.clinic_id);
        return clinic?.state_abbr === stateFilter;
      });
    }

    if (cityFilter !== "all") {
      filtered = filtered.filter((service) => {
        const clinic = clinics.find((c) => c.id === service.clinic_id);
        return clinic?.city === cityFilter;
      });
    }

    if (convenioFilter !== "all") {
      filtered = filtered.filter((service) => {
        let isMedCorporate = (service.price_med_corporate ?? 0) > 0;
        let linkedConvenioId = null;
        
        if (!isMedCorporate) {
          const cs = convenioServicos.find((c) => c.service_id === service.id);
          if (cs) {
            if (cs.convenio_id === "med_corporate") isMedCorporate = true;
            else linkedConvenioId = cs.convenio_id;
          }
        }

        if (convenioFilter === "particular") {
          return !isMedCorporate && !linkedConvenioId;
        } else if (convenioFilter === "med_corporate") {
          return isMedCorporate;
        } else {
          return linkedConvenioId === convenioFilter;
        }
      });
    }

    setFilteredServices(filtered);
    setCurrentPage(1);
  }, [services, nameFilter, specialtyFilter, classeFilter, obsFilter, clinicFilter, stateFilter, cityFilter, convenioFilter, clinics, convenios, convenioServicos]);



  useEffect(() => {
    filterServices();
  }, [filterServices]);

  const clearFilters = () => {
    setNameFilter("");
    setConvenioFilter("all");
    setStateFilter("all");
    setCityFilter("all");
    setClinicFilter("all");
    setSpecialtyFilter("");
    setClasseFilter("");
    setObsFilter("");
  };

  const handleSaveService = async (serviceData: ServiceFormSavePayload) => {
    try {
      const { _medCorporateVinculo, _creation, ...dataToSave } = serviceData as Record<string, unknown>;
      let savedId: string | undefined;

      if (editingService) {
        await Service.update(editingService.id, dataToSave);
        savedId = editingService.id;
      } else {
        const clinicId = selectedClinicForForm;
        if (!clinicId) {
          alert("Selecione uma clínica.");
          return;
        }
        const creationRows = _creation as ServiceCreateRowPayload[] | undefined;
        if (!Array.isArray(creationRows) || creationRows.length === 0) {
          alert("Nenhum procedimento para criar.");
          return;
        }
        for (const proc of creationRows) {
          const base = {
            name: proc.name,
            specialty: proc.specialty,
            classe: proc.classe,
            categoria: proc.categoria,
            obs: proc.obs,
            status: proc.status,
            professionals: proc.professionals,
            duration_minutes: 0,
            clinic_id: clinicId,
          };

          const isParticular = proc.convenio === "particular";
          const vt = proc.particular.valor_total;
          const particularCreated = await Service.create({
            ...base,
            is_particular: isParticular,
            valor_total: vt,
            valor_clinica: proc.particular.valor_clinica,
            valor_prestador: proc.particular.valor_prestador,
            price: vt,
            price_med_corporate: 0,
          });

          if (!isParticular && particularCreated?.id) {
            await ConvenioServico.create({
              clinica_id: clinicId,
              service_id: particularCreated.id,
              convenio_id: proc.convenio,
              valor_total: vt,
              valor_clinica: proc.particular.valor_clinica,
              valor_prestador: proc.particular.valor_prestador,
            });
          }

          if (isParticular && proc.medCorporate && particularCreated?.id) {
            const vtm = proc.medCorporate.valor_total;
            const medCreated = await Service.create({
              ...base,
              is_particular: false,
              valor_total: vtm,
              valor_clinica: proc.medCorporate.valor_clinica,
              valor_prestador: proc.medCorporate.valor_prestador,
              price: vtm,
              price_med_corporate: vtm,
            });

            if (medCreated?.id) {
              await ServicoVinculado.create({
                clinic_id: clinicId,
                id_origem: particularCreated.id,
                id_destino: medCreated.id,
              });
            }
          }
        }
      }

      // Atualizar vínculo se fornecido (fluxo de edição)
      if (_medCorporateVinculo !== undefined && savedId) {
        // Remove vínculos existentes para este serviço
        const linksToRemove = servicosVinculados.filter((v) => v.id_origem === savedId);
        await Promise.all(linksToRemove.map((link) => ServicoVinculado.delete(link.id)));

        // Cria novo vínculo se selecionado
        if (_medCorporateVinculo && _medCorporateVinculo !== 'none') {
          await ServicoVinculado.create({
            clinic_id: selectedClinicForForm,
            id_origem: savedId,
            id_destino: _medCorporateVinculo
          });
        }
      }

      setShowForm(false);
      setEditingService(null);
      setSelectedClinicForForm("");
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar procedimento:", error);
      const msg = error instanceof Error ? error.message : String(error);
      alert("Erro ao salvar procedimento: " + msg);
    }
  };

  const handleEditService = (service: EnrichedAdminService) => {
    setEditingService(service);
    setSelectedClinicForForm(service.clinic_id ?? "");
    setShowForm(true);
  };

  const handleDeleteService = async (service: EnrichedAdminService) => {
    if (window.confirm(`Deseja realmente excluir o procedimento "${service.name}"?`)) {
      try {
        await Service.delete(service.id);
        loadData();
      } catch (error: unknown) {
        console.error("Erro ao excluir procedimento:", error);
        const msg = error instanceof Error ? error.message : String(error);
        alert("Erro ao excluir procedimento: " + msg);
      }
    }
  };

  const getProfessionalsForClinic = (clinicId: string) => {
    // Suporta tanto clinic_ids (array) quanto clinic_id (string) para retrocompatibilidade
    return professionals.filter((p) => {
      if (p.status !== 'ativo') return false;
      
      // Verifica se o profissional tem clinic_ids (array)
      if (Array.isArray(p.clinic_ids)) {
        return p.clinic_ids.includes(clinicId);
      }
      
      // Retrocompatibilidade com clinic_id (string)
      return p.clinic_id === clinicId;
    });
  };

  const handleViewService = (service: EnrichedAdminService) => {
    setSelectedService(service);
    setShowServiceModal(true);
  };

  const handleViewClinicFromService = (clinicId: string) => {
    const clinic = clinics.find((c) => c.id === clinicId);
    if (clinic) {
      setShowServiceModal(false);
      setSelectedClinic(clinic);
      setShowClinicModal(true);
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
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Procedimentos
            </h1>
            <p className="text-slate-600">
              Visualize todos os procedimentos cadastrados nas clínicas
            </p>
          </div>
          {isSuperAdmin && (
            <Button
              onClick={() => {
                setEditingService(null);
                setSelectedClinicForForm("");
                setShowForm(true);
              }}
              className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Novo Procedimento
            </Button>
          )}
        </div>

        {/* Filtros */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Linha 1: 4 filtros */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <Label>Nome do Procedimento</Label>
                <Input
                  placeholder="Buscar por nome..."
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Convênio</Label>
                <Select value={convenioFilter} onValueChange={setConvenioFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="particular">Particular</SelectItem>
                    <SelectItem value="med_corporate">MED Corporate</SelectItem>
                    {convenios.filter((c) => c.nome_convenio?.toLowerCase() !== "particular").map((convenio) => (
                      <SelectItem key={convenio.id} value={convenio.id}>
                        {convenio.nome_convenio}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Estado</Label>
                <Select value={stateFilter} onValueChange={setStateFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"].map(uf => (
                      <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Cidade</Label>
                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {stateFilter !== "all" && citiesByState[stateFilter]?.map((city) => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Linha 2: 4 filtros */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label>Clínica</Label>
                <Select value={clinicFilter} onValueChange={setClinicFilter}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Todas as Clínicas" />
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
                <Label>Especialidade</Label>
                <Input
                  placeholder="Buscar por especialidade..."
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Classe</Label>
                <Input
                  placeholder="Buscar por classe..."
                  value={classeFilter}
                  onChange={(e) => setClasseFilter(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Obs (Observações)</Label>
                <Input
                  placeholder="Buscar nas observações..."
                  value={obsFilter}
                  onChange={(e) => setObsFilter(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <p className="text-sm text-slate-500">
                {filteredServices.length} procedimento(s) encontrado(s)
              </p>
              <Button variant="outline" onClick={clearFilters}>
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Procedimentos */}
        <Card className="shadow-lg border-0">
          <CardContent className="p-0">
            <Table className="text-xs">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Clínica</TableHead>
                  <TableHead className="text-xs">Nome</TableHead>
                  <TableHead className="text-xs">Especialidade</TableHead>
                  <TableHead className="text-xs">Classe</TableHead>
                  <TableHead className="text-xs text-right">Valor</TableHead>
                  <TableHead className="text-xs">Convênio</TableHead>
                  <TableHead className="text-xs">Obs</TableHead>
                  <TableHead className="text-xs text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredServices.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((service) => {
                  const clinic = clinics.find((c) => c.id === service.clinic_id);
                  const clinicName = clinic?.nickname || clinic?.name || '-';
                  const serviceName = service.name || '-';
                  const obs = service.obs || '';

                  return (
                    <TableRow key={service.id} className="hover:bg-slate-50">
                      <TableCell className="font-medium" title={clinicName}>
                        {clinicName.length > 15 ? clinicName.substring(0, 15) + '...' : clinicName}
                      </TableCell>
                      <TableCell className="font-medium" title={serviceName}>
                        {serviceName.length > 20 ? serviceName.substring(0, 20) + '...' : serviceName}
                      </TableCell>
                      <TableCell>{service.specialty || '-'}</TableCell>
                      <TableCell>{service.classe || '-'}</TableCell>
                      <TableCell className="text-right">
                        R$ {(service.valor_total ?? service.price)?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {(() => {
                          if ((service.price_med_corporate ?? 0) > 0) return "MED Corporate";
                          const cs = convenioServicos.find((c) => c.service_id === service.id);
                          if (cs) {
                            if (cs.convenio_id === "med_corporate") return "MED Corporate";
                            return convenios.find((c) => c.id === cs.convenio_id)?.nome_convenio || "Convênio";
                          }
                          return "Particular";
                        })()}
                      </TableCell>
                      <TableCell title={obs}>
                        {obs.length > 15 ? obs.substring(0, 15) + '...' : obs || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm"
                            onClick={(e) => { e.stopPropagation(); handleViewService(service); }}
                            className="hover:bg-blue-50 text-blue-600" title="Visualizar">
                            <Eye className="w-4 h-4" />
                          </Button>
                          {isSuperAdmin && (
                            <>
                              <Button variant="ghost" size="sm"
                                onClick={(e) => { e.stopPropagation(); handleEditService(service); }}
                                className="hover:bg-emerald-50" title="Editar">
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm"
                                onClick={(e) => { e.stopPropagation(); handleDeleteService(service); }}
                                className="hover:bg-red-50 text-red-600" title="Excluir">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {filteredServices.length === 0 && (
              <div className="text-center py-12">
                <Stethoscope className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-600 mb-2">Nenhum procedimento encontrado</h3>
                <p className="text-slate-500">Tente ajustar os filtros de busca</p>
              </div>
            )}
            <TablePagination total={filteredServices.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </CardContent>
        </Card>

        {/* Modal de Formulário de Procedimento */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-[#007066]" />
                {editingService ? "Editar Procedimento" : "Novo Procedimento"}
              </DialogTitle>
            </DialogHeader>

            {/* Seleção de Clínica */}
            {!editingService && (
              <div className="mb-4">
                <Label>Selecione a Clínica *</Label>
                <Select value={selectedClinicForForm} onValueChange={setSelectedClinicForForm}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecione uma clínica" />
                  </SelectTrigger>
                  <SelectContent>
                    {clinics.map((clinic) => (
                      <SelectItem key={clinic.id} value={String(clinic.id)}>
                        {clinic.nickname || clinic.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {editingService && (
              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  <strong>Clínica:</strong> {clinics.find(c => c.id === editingService.clinic_id)?.nickname || editingService.clinic_name}
                </p>
              </div>
            )}

            {(selectedClinicForForm || editingService) && (
              <>
                <ServiceForm
                  service={
                    editingService
                      ? ({
                          name: editingService.name,
                          specialty: editingService.specialty,
                          classe: editingService.classe,
                          categoria: editingService.categoria,
                          obs: editingService.obs,
                          status: editingService.status,
                          professionals: editingService.professionals,
                          valor_total: editingService.valor_total ?? editingService.price,
                          valor_clinica: editingService.valor_clinica,
                        } satisfies ServiceForEdit)
                      : null
                  }
                  professionals={getProfessionalsForClinic(
                    editingService?.clinic_id || selectedClinicForForm || ""
                  )}
                  convenios={convenios
                    .filter((c) => c.clinica_id === (editingService?.clinic_id || selectedClinicForForm))
                    .map((c) => ({ id: c.id, nome_convenio: c.nome_convenio ?? c.id }))}
                  onSave={handleSaveService}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingService(null);
                    setSelectedClinicForForm("");
                  }}
                />
              </>
            )}

            {!selectedClinicForForm && !editingService && (
              <p className="text-center text-slate-500 py-8">
                Selecione uma clínica para cadastrar o procedimento
              </p>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de Visualização do Procedimento */}
        <Dialog open={showServiceModal} onOpenChange={setShowServiceModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-[#007066]" />
                Detalhes do Procedimento
              </DialogTitle>
            </DialogHeader>
            {selectedService && (
              <div className="space-y-6">
                {/* Clínica - Clicável */}
                <div 
                  className="bg-gradient-to-r from-[#007066] to-[#005a52] text-white p-4 rounded-lg cursor-pointer hover:from-[#005a52] hover:to-[#004a44] transition-all"
                  onClick={() => handleViewClinicFromService(selectedService.clinic_id ?? "")}
                >
                  <p className="text-xs text-emerald-200 mb-1">Clínica</p>
                  <h3 className="text-xl font-bold">
                    {clinics.find(c => c.id === selectedService.clinic_id)?.name || selectedService.clinic_name}
                  </h3>
                  {clinics.find(c => c.id === selectedService.clinic_id)?.nickname && (
                    <p className="text-emerald-100 text-sm mt-1">{clinics.find(c => c.id === selectedService.clinic_id)?.nickname}</p>
                  )}
                  <p className="text-xs text-emerald-200 mt-1">Clique para ver detalhes da clínica</p>
                </div>

                {/* Informações Básicas */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-700">Informações do Procedimento</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Nome</p>
                      <p className="font-medium text-slate-700">{selectedService.name}</p>
                    </div>
                    {selectedService.specialty && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Especialidade</p>
                        <p className="font-medium text-slate-700">{selectedService.specialty}</p>
                      </div>
                    )}
                    {selectedService.classe && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Classe</p>
                        <p className="font-medium text-slate-700">{selectedService.classe}</p>
                      </div>
                    )}
                    {!!selectedService.duration_minutes && selectedService.duration_minutes > 0 && (
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-xs text-slate-500">Duração</p>
                        <p className="font-medium text-slate-700">{selectedService.duration_minutes} minutos</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Valores */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-700">Valores</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Valor Total</p>
                      <p className="font-bold text-slate-700 text-xl">
                        R$ {(selectedService.valor_total ?? selectedService.price)?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}
                      </p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-blue-600">Valor Clínica</p>
                      <p className="font-bold text-blue-700 text-xl">
                        R$ {selectedService.valor_clinica?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}
                      </p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-lg">
                      <p className="text-xs text-emerald-600">Valor Prestador</p>
                      <p className="font-bold text-emerald-700 text-xl">
                        R$ {selectedService.valor_prestador?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Profissionais Habilitados */}
                {selectedService.professional_names && selectedService.professional_names.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-slate-700">Profissionais Habilitados</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedService.professional_names.map((name: string, index: number) => (
                        <Badge key={index} className="bg-indigo-100 text-indigo-700">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Observações */}
                {selectedService.obs && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-slate-700">Observações</h4>
                    <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg whitespace-pre-line">
                      {selectedService.obs}
                    </p>
                  </div>
                )}

                {/* Status */}
                <div className="pt-4 border-t">
                  <Badge className={selectedService.status === "ativo" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                    {selectedService.status === "ativo" ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de Convênios do Serviço */}
        <ServiceConveniosModal
          open={showConveniosModal}
          onOpenChange={(v) => { setShowConveniosModal(v); if (!v) setServiceForConvenios(null); }}
          service={serviceForConvenios}
          clinicId={serviceForConvenios?.clinic_id ?? ""}
          convenios={convenios.filter((c) => c.clinica_id === serviceForConvenios?.clinic_id)}
        />

        {/* Modal de Visualização da Clínica */}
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
                        {new Date(selectedClinic.credentialing_date).toLocaleDateString('pt-BR')}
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

                {/* Observações */}
                {selectedClinic.notes && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                      <FileText className="w-4 h-4" /> Observações
                    </h4>
                    <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
                      {selectedClinic.notes}
                    </p>
                  </div>
                )}

                {/* Status e Plano */}
                <div className="flex gap-2 pt-4 border-t">
                  <Badge className={
                    selectedClinic.status === "active" 
                      ? "bg-green-100 text-green-800" 
                      : selectedClinic.status === "inactive"
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                  }>
                    {selectedClinic.status === "active" ? "Ativa" : 
                     selectedClinic.status === "inactive" ? "Inativa" : "Suspensa"}
                  </Badge>
                  <Badge className={
                    selectedClinic.subscription_plan === "basic" 
                      ? "bg-blue-100 text-blue-800" 
                      : selectedClinic.subscription_plan === "premium"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-orange-100 text-orange-800"
                  }>
                    {selectedClinic.subscription_plan === "basic" ? "Básico" :
                     selectedClinic.subscription_plan === "premium" ? "Premium" : "Enterprise"}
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