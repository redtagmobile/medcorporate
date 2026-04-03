import { useState, useEffect } from "react";
import { Service } from "@/entities/Service";
import { Professional } from "@/entities/Professional";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ConvenioServico } from "@/entities/ConvenioServico";
import { ServicoVinculado } from "@/entities/ServicoVinculado";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Stethoscope, Plus, Search, Edit, Trash2, Eye } from "lucide-react";

import ServiceForm, { type ServiceFormSavePayload, type ServiceEditSavePayload } from "../components/clinic/ServiceForm";
import TablePagination from "../components/ui/TablePagination";

type ClinicSessionUser = {
  clinic_id?: string;
  id?: string;
  user_category?: string;
};

type ConvenioEmpresaRow = { id: string; nome_convenio?: string; ativo?: boolean };
type ConvenioServicoRow = {
  service_id?: string;
  convenio_id?: string;
  preco_convenio?: number;
  valor_clinica?: number;
  valor_total?: number;
  valor_prestador?: number;
  clinica_id?: string;
};
type ServicoVinculadoRow = {
  id: string;
  id_origem?: string;
  id_destino?: string;
  clinic_id?: string;
};
type ProfessionalRow = {
  id: string;
  full_name?: string;
  status?: string;
  clinic_ids?: string[];
  clinic_id?: string;
};

type ServiceRow = {
  id: string;
  name?: string;
  specialty?: string;
  classe?: string;
  categoria?: string;
  obs?: string;
  status?: string;
  professionals?: string[];
  clinic_id?: string;
  is_particular?: boolean;
  valor_total?: number;
  valor_clinica?: number;
  valor_prestador?: number;
  price?: number;
  price_med_corporate?: number;
  duration_minutes?: number;
  category?: string;
  description?: string;
  professionalNames?: string[];
  convenio_id?: string;
};

export default function Services() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [filteredServices, setFilteredServices] = useState<ServiceRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [convenios, setConvenios] = useState<ConvenioEmpresaRow[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [convenioFilter, setConvenioFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [classeFilter, setClasseFilter] = useState("");
  const [obsFilter, setObsFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRow | null>(null);
  const [user, setUser] = useState<ClinicSessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [convenioServicos, setConvenioServicos] = useState<ConvenioServicoRow[]>([]);
  const [allConvenios, setAllConvenios] = useState<ConvenioEmpresaRow[]>([]);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingService, setViewingService] = useState<ServiceRow | null>(null);
  const [servicosVinculados, setServicosVinculados] = useState<ServicoVinculadoRow[]>([]);
  const [medCorporateServices, setMedCorporateServices] = useState<ServiceRow[]>([]);

  const getConvenioNameForService = (service: ServiceRow | null | undefined) => {
    const cs = convenioServicos.find(c => c.service_id === service?.id);
    if (cs) {
      if (cs.convenio_id === "med_corporate") return "MED Corporate";
      return allConvenios.find(c => c.id === cs.convenio_id)?.nome_convenio || "Convênio";
    }
    if ((service?.price_med_corporate ?? 0) > 0) return "MED Corporate";
    if (servicosVinculados.some(v => v.id_destino === service?.id)) return "MED Corporate";
    return "Particular";
  };

  const getServicePriceForTable = (service: ServiceRow) => {
    if (convenioFilter === "med_corporate") {
      if ((service.price_med_corporate ?? 0) > 0) return service.price_med_corporate ?? 0;
      const vinculo = servicosVinculados.find(v => v.id_origem === service.id);
      if (vinculo) {
        const medCorp = medCorporateServices.find(s => s.id === vinculo.id_destino);
        if (medCorp?.price_med_corporate) return medCorp.price_med_corporate;
      }
    }
    return service.valor_total ?? service.price;
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterServices();
  }, [services, searchTerm, convenioFilter, specialtyFilter, classeFilter, obsFilter]);

  const loadData = async () => {
    try {
      let sessionUser: ClinicSessionUser | null = null;
      try {
        const raw = sessionStorage.getItem("clinic_user");
        if (raw) sessionUser = JSON.parse(raw) as ClinicSessionUser;
      } catch {
        sessionUser = null;
      }
      setUser(sessionUser);

      if (sessionUser?.clinic_id) {
        const cid = sessionUser.clinic_id;
        const [servicesData, professionalsData, conveniosData, convenioServicosData, vinculos, medCorpData] =
          await Promise.all([
            Service.filter({ clinic_id: cid }, "-created_date"),
            Professional.filter({ clinic_ids: cid }),
            ConvenioEmpresa.filter({ clinica_id: cid }),
            ConvenioServico.filter({ clinica_id: cid }),
            ServicoVinculado.filter({ clinic_id: cid }),
            Service.filter({ price_med_corporate: { $gt: 0 }, status: "ativo" } as Record<string, unknown>),
          ]);

        const conveniosTyped = conveniosData as ConvenioEmpresaRow[];
        const professionalsTyped = professionalsData as ProfessionalRow[];

        const conveniosAtivos = conveniosTyped.filter(
          (conv) => conv.ativo !== false && conv.nome_convenio?.toLowerCase() !== "particular"
        );
        setAllConvenios(conveniosTyped);

        const enrichedServices = (servicesData as ServiceRow[]).map((service) => ({
          ...service,
          professionalNames: service.professionals
            ? service.professionals.map((profId) => {
                const prof = professionalsTyped.find((p) => p.id === profId);
                return prof?.full_name || "Profissional não encontrado";
              })
            : [],
        }));

        setServices(enrichedServices);
        setProfessionals(professionalsTyped);
        setConvenios(conveniosAtivos);
        setConvenioServicos(convenioServicosData as ConvenioServicoRow[]);
        setServicosVinculados(vinculos as ServicoVinculadoRow[]);
        setMedCorporateServices(medCorpData as ServiceRow[]);
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const filterServices = () => {
    let filtered = [...services];

    if (searchTerm) {
      filtered = filtered.filter((service) =>
        (service.name ?? "").toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (specialtyFilter) {
      filtered = filtered.filter(s => s.specialty?.toLowerCase().includes(specialtyFilter.toLowerCase()));
    }
    if (classeFilter) {
      filtered = filtered.filter(s => s.classe?.toLowerCase().includes(classeFilter.toLowerCase()));
    }
    if (obsFilter) {
      filtered = filtered.filter(s => s.obs?.toLowerCase().includes(obsFilter.toLowerCase()));
    }

    if (convenioFilter === "particular") {
      filtered = filtered.filter(service => service.is_particular === true);
    } else if (convenioFilter === "med_corporate") {
      filtered = filtered.filter(
        (service) => service.is_particular === false && (service.price_med_corporate ?? 0) > 0
      );
    } else if (convenioFilter !== "all") {
      // Convênio específico
      filtered = filtered.filter(service =>
        service.is_particular !== true &&
        convenioServicos.some(cs => cs.service_id === service.id && cs.convenio_id === convenioFilter)
      );
    }

    // Ordem de prioridade: Particular primeiro, depois MED Corporate, depois convênios
    filtered.sort((a, b) => {
      const aIsParticular = a.is_particular === true || (!convenioServicos.some(cs => cs.service_id === a.id) && a.is_particular !== false);
      const bIsParticular = b.is_particular === true || (!convenioServicos.some(cs => cs.service_id === b.id) && b.is_particular !== false);
      if (aIsParticular && !bIsParticular) return -1;
      if (!aIsParticular && bIsParticular) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });

    setFilteredServices(filtered);
  };

  const handleSaveService = async (serviceData: ServiceFormSavePayload) => {
    try {
      const cid = user?.clinic_id;
      if (!cid) return;

      if (editingService && !("_creation" in serviceData)) {
        const baseData = serviceData as ServiceEditSavePayload;
        await Service.update(editingService.id, {
          name: baseData.name,
          specialty: baseData.specialty,
          classe: baseData.classe,
          categoria: baseData.categoria,
          obs: baseData.obs,
          status: baseData.status,
          professionals: baseData.professionals,
        });
      } else if ("_creation" in serviceData && serviceData._creation) {
        for (const proc of serviceData._creation) {
          const base = {
            name: proc.name,
            specialty: proc.specialty,
            classe: proc.classe,
            categoria: proc.categoria,
            obs: proc.obs,
            status: proc.status,
            professionals: proc.professionals,
            duration_minutes: 0,
            clinic_id: cid,
          };

          const isParticular = proc.convenio === 'particular';

          // Serviço principal (particular ou convênio)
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

          // Se convênio específico (não particular), cria registro de convênio
          if (!isParticular && particularCreated?.id) {
            await ConvenioServico.create({
              clinica_id: cid,
              service_id: particularCreated.id,
              convenio_id: proc.convenio,
              valor_total: vt,
              valor_clinica: proc.particular.valor_clinica,
              valor_prestador: proc.particular.valor_prestador,
            });
          }

          // MED Corporate (apenas se informado e apenas para particular)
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
                clinic_id: cid,
                id_origem: particularCreated.id,
                id_destino: medCreated.id,
              });
            }
          }
        }
      }

      setShowForm(false);
      setEditingService(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar serviço:", error);
    }
  };

  const handleEditService = (service: ServiceRow) => {
    const convenioLink = convenioServicos.find(cs => cs.service_id === service.id);
    const convenioId =
      convenioLink?.convenio_id || ((service.price_med_corporate ?? 0) > 0 ? "med_corporate" : "particular");
    setEditingService({ ...service, convenio_id: convenioId });
    setShowForm(true);
  };

  const handleDeleteService = async (service: ServiceRow) => {
    if (window.confirm(`Deseja realmente excluir o procedimento "${service.name ?? ""}"?`)) {
      try {
        await Service.delete(service.id);
        loadData();
      } catch (error: unknown) {
        console.error("Erro ao excluir procedimento:", error);
        alert(
          "Erro ao excluir procedimento: " + (error instanceof Error ? error.message : String(error))
        );
      }
    }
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
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Procedimentos
            </h1>
            <p className="text-slate-600">
              Gerencie todos os procedimentos cadastrados pela clínica
            </p>
          </div>
          {user?.user_category !== "recepcao" && (
            <div className="flex gap-2 flex-wrap justify-end">
              <Button
                onClick={() => {
                  setEditingService(null);
                  setShowForm(true);
                }}
                className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Novo Procedimento
              </Button>
            </div>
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <Label>Nome do Procedimento</Label>
                <Input
                  placeholder="Buscar por nome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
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
                    {convenios.map((convenio) => (
                      <SelectItem key={convenio.id} value={convenio.id}>
                        {convenio.nome_convenio}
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
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
          </CardContent>
        </Card>

        {/* Services Table */}
        <Card className="shadow-lg">
          <CardContent className="p-0">
            <Table className="text-xs">
              <TableHeader>
                <TableRow>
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
                  const serviceName = service.name || '-';
                  const obs = service.obs || '';

                  return (
                    <TableRow key={service.id} className="hover:bg-slate-50">
                      <TableCell className="font-medium" title={serviceName}>
                        {serviceName.length > 20 ? serviceName.substring(0, 20) + '...' : serviceName}
                      </TableCell>
                      <TableCell>{service.specialty || '-'}</TableCell>
                      <TableCell>{service.classe || '-'}</TableCell>
                      <TableCell className="text-right">
                        R$ {(getServicePriceForTable(service))?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {getConvenioNameForService(service)}
                      </TableCell>

                      <TableCell title={obs}>
                        {obs.length > 15 ? obs.substring(0, 15) + '...' : obs || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setViewingService(service); setShowViewModal(true); }}
                            className="hover:bg-blue-50 text-blue-600"
                            title="Visualizar"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          {user?.user_category !== "recepcao" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditService(service)}
                                className="hover:bg-emerald-50"
                                title="Editar"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteService(service)}
                                className="hover:bg-red-50 text-red-600"
                                title="Excluir"
                              >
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
                <h3 className="text-xl font-semibold text-slate-600 mb-2">{searchTerm ? "Nenhum serviço encontrado" : "Nenhum serviço cadastrado"}</h3>
                <p className="text-slate-500">{searchTerm ? "Tente ajustar os termos de busca" : "Comece cadastrando seu primeiro serviço"}</p>
              </div>
            )}
            <TablePagination total={filteredServices.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </CardContent>
        </Card>

        {/* Service Form Dialog */}
         {user?.user_category !== "recepcao" && (
           <Dialog open={showForm} onOpenChange={setShowForm}>
             <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
               <DialogHeader>
                 <DialogTitle>
                   {editingService ? "Editar Serviço" : "Novo Serviço"}
                 </DialogTitle>
               </DialogHeader>
               <ServiceForm
                 service={editingService || null}
                 professionals={professionals}
                 convenios={convenios.map((c) => ({
                   id: c.id,
                   nome_convenio: c.nome_convenio ?? c.id,
                 }))}
                 onSave={handleSaveService}
                 onCancel={() => { setShowForm(false); setEditingService(null); }}
               />
             </DialogContent>
           </Dialog>
         )}

        {/* Modal de Visualização */}
        <Dialog open={showViewModal} onOpenChange={setShowViewModal}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-[#007066]" />
                Detalhes do Procedimento
              </DialogTitle>
            </DialogHeader>
            {viewingService && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3 rounded-lg col-span-2">
                    <p className="text-xs text-slate-500">Nome</p>
                    <p className="font-semibold text-slate-800">{viewingService.name}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Convênio</p>
                    <p className="font-medium text-slate-700">{getConvenioNameForService(viewingService)}</p>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-lg">
                    <p className="text-xs text-emerald-600">Valor Total</p>
                    <p className="font-bold text-emerald-700">R$ {(getServicePriceForTable(viewingService))?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}</p>
                  </div>
                  {viewingService.specialty && (
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Especialidade</p>
                      <p className="font-medium text-slate-700">{viewingService.specialty}</p>
                    </div>
                  )}
                  {viewingService.classe && (
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Classe</p>
                      <p className="font-medium text-slate-700">{viewingService.classe}</p>
                    </div>
                  )}
                  {viewingService.categoria && (
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Categoria</p>
                      <p className="font-medium text-slate-700">{viewingService.categoria}</p>
                    </div>
                  )}
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Valor Clínica</p>
                    <p className="font-medium text-slate-700">R$ {viewingService.valor_clinica?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Valor Prestador</p>
                    <p className="font-medium text-slate-700">R$ {viewingService.valor_prestador?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || "0,00"}</p>
                  </div>
                </div>
                {viewingService.obs && (
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Descrição / Observações</p>
                    <p className="text-sm text-slate-700 whitespace-pre-line">{viewingService.obs}</p>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-2 border-t">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${viewingService.status === 'ativo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {viewingService.status === 'ativo' ? 'Ativo' : 'Inativo'}
                  </span>
                  {(viewingService.professionalNames?.length ?? 0) > 0 && (
                    <span className="text-xs text-slate-500">
                      {viewingService.professionalNames?.length ?? 0} prestador(es)
                    </span>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        </div>
        </div>
        );
        }