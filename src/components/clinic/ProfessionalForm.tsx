import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { UserCheck, Stethoscope, Phone, Save, X, Clock, Plus, Trash2, ClipboardList, Check, ChevronsUpDown, Lock, Building2, Upload, MapPin } from "lucide-react";
import { base44 } from "@/api/base44Client";

type WorkPeriod = { start: string; end: string };
type WorkDay = { active: boolean; periods: WorkPeriod[] };
type WorkHoursMap = Record<string, WorkDay>;

type ProfessionalDoc = {
  tipo: string;
  nome: string;
  url: string;
  data_upload: string;
};

type ServiceRow = { id: string; name?: string; clinic_id?: string; status?: string };
type ClinicRow = { id: string; nickname?: string; name?: string };

export type ProfessionalPartial = {
  full_name?: string;
  photo_url?: string;
  cpf?: string;
  specialty?: string;
  categorias?: string[];
  conselho_profissional?: string;
  crm?: string;
  phone?: string;
  email?: string;
  password?: string;
  user_category?: string;
  clinic_ids?: string[];
  services?: string[];
  status?: string;
  commission_percentage?: number;
  professional_percentage?: number;
  valor_prestador?: number;
  work_hours?: WorkHoursMap;
  max_patients_per_day?: number;
  address?: Partial<{
    zip_code: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  }>;
  documentos?: ProfessionalDoc[];
};

export type ProfessionalFormState = {
  full_name: string;
  photo_url: string;
  cpf: string;
  specialty: string;
  categorias: string[];
  conselho_profissional: string;
  crm: string;
  phone: string;
  email: string;
  password: string;
  user_category: string;
  clinic_ids: string[];
  services: string[];
  status: string;
  commission_percentage: number;
  professional_percentage: number;
  valor_prestador: number;
  work_hours: WorkHoursMap;
  max_patients_per_day: number;
  address: {
    zip_code: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  documentos: ProfessionalDoc[];
};

type ProfessionalFormProps = {
  professional?: ProfessionalPartial | null;
  onSave: (data: ProfessionalFormState) => void;
  onCancel: () => void;
  allServices?: ServiceRow[];
  allClinics?: ClinicRow[];
  currentClinicId?: string | null;
  isClinicView?: boolean;
};

const BRAZILIAN_STATES = [
  { name: "Acre", abbr: "AC" }, { name: "Alagoas", abbr: "AL" }, { name: "Amapá", abbr: "AP" },
  { name: "Amazonas", abbr: "AM" }, { name: "Bahia", abbr: "BA" }, { name: "Ceará", abbr: "CE" },
  { name: "Distrito Federal", abbr: "DF" }, { name: "Espírito Santo", abbr: "ES" }, { name: "Goiás", abbr: "GO" },
  { name: "Maranhão", abbr: "MA" }, { name: "Mato Grosso", abbr: "MT" }, { name: "Mato Grosso do Sul", abbr: "MS" },
  { name: "Minas Gerais", abbr: "MG" }, { name: "Pará", abbr: "PA" }, { name: "Paraíba", abbr: "PB" },
  { name: "Paraná", abbr: "PR" }, { name: "Pernambuco", abbr: "PE" }, { name: "Piauí", abbr: "PI" },
  { name: "Rio de Janeiro", abbr: "RJ" }, { name: "Rio Grande do Norte", abbr: "RN" },
  { name: "Rio Grande do Sul", abbr: "RS" }, { name: "Rondônia", abbr: "RO" }, { name: "Roraima", abbr: "RR" },
  { name: "Santa Catarina", abbr: "SC" }, { name: "São Paulo", abbr: "SP" }, { name: "Sergipe", abbr: "SE" },
  { name: "Tocantins", abbr: "TO" }
];

export default function ProfessionalForm({
  professional,
  onSave,
  onCancel,
  allServices = [],
  allClinics = [],
  currentClinicId = null,
  isClinicView = false,
}: ProfessionalFormProps) {
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const initializeWorkHours = (existingHours?: WorkHoursMap): WorkHoursMap => {
    const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
    const initialized: WorkHoursMap = {};

    days.forEach((day) => {
      if (existingHours?.[day] && Array.isArray(existingHours[day].periods)) {
        initialized[day] = existingHours[day];
      } else {
        initialized[day] = { active: false, periods: [{ start: "08:00", end: "17:00" }] };
      }
    });

    return initialized;
  };

  const [formData, setFormData] = useState<ProfessionalFormState>({
    full_name: professional?.full_name || "",
    photo_url: professional?.photo_url || "",
    cpf: professional?.cpf || "",
    specialty: professional?.specialty || "",
    categorias: professional?.categorias || [],
    conselho_profissional: professional?.conselho_profissional || "",
    crm: professional?.crm || "",
    phone: professional?.phone || "",
    email: professional?.email || "",
    password: professional?.password || "",
    user_category: professional?.user_category || "profissional_recepcao",
    clinic_ids: isClinicView && currentClinicId ? (professional?.clinic_ids || [currentClinicId]) : (professional?.clinic_ids || []),
    services: professional?.services || [],
    status: professional?.status || "ativo",
    commission_percentage: professional?.commission_percentage || 0,
    professional_percentage: professional?.professional_percentage || 0,
    valor_prestador: professional?.valor_prestador || 0,
    work_hours: initializeWorkHours(professional?.work_hours),
    max_patients_per_day: professional?.max_patients_per_day || 0,
    address: {
      zip_code: professional?.address?.zip_code || "",
      street: professional?.address?.street || "",
      number: professional?.address?.number || "",
      complement: professional?.address?.complement || "",
      neighborhood: professional?.address?.neighborhood || "",
      city: professional?.address?.city || "",
      state: professional?.address?.state || "",
    },
    documentos: professional?.documentos || [],
  });

  const [openServicesPopover, setOpenServicesPopover] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handleAddressChange = (field: keyof ProfessionalFormState["address"], value: string) => {
    setFormData((prev) => ({ ...prev, address: { ...prev.address, [field]: value } }));
  };

  const handleStateChange = async (abbr: string) => {
    handleAddressChange("state", abbr);
    handleAddressChange("city", "");
    setLoadingCities(true);
    try {
      const response = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${abbr}/municipios?orderBy=nome`);
      const data = (await response.json()) as { nome: string }[];
      setCities(data.map((c) => c.nome));
    } catch { setCities([]); }
    setLoadingCities(false);
  };

  const handleZipCodeChange = async (zipCode: string) => {
    handleAddressChange("zip_code", zipCode);
    const clean = zipCode.replace(/\D/g, '');
    if (clean.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
        const data = (await res.json()) as {
          erro?: boolean;
          logradouro?: string;
          bairro?: string;
          localidade?: string;
          uf?: string;
        };
        if (!data.erro) {
          setFormData(prev => ({
            ...prev,
            address: {
              ...prev.address,
              street: data.logradouro || prev.address.street,
              neighborhood: data.bairro || prev.address.neighborhood,
              city: data.localidade || prev.address.city,
              state: data.uf || prev.address.state,
            }
          }));
          const citiesRes = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${data.uf}/municipios?orderBy=nome`);
          const citiesData = (await citiesRes.json()) as { nome: string }[];
          setCities(citiesData.map((c) => c.nome));
        }
      } catch { }
    }
  };

  useEffect(() => {
    if (formData.address?.state) {
      fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${formData.address.state}/municipios?orderBy=nome`)
        .then((r) => r.json())
        .then((data: { nome: string }[]) => setCities(data.map((c) => c.nome)))
        .catch(() => {});
    }
  }, []);

  // Filtra serviços baseado nas clínicas selecionadas
  // Se for visão de clínica, mostra apenas os serviços da clínica atual
  const availableServices = allServices.filter(service => {
    if (isClinicView && currentClinicId) {
      return service.clinic_id === currentClinicId && service.status === 'ativo';
    }
    return (
      !!service.clinic_id &&
      formData.clinic_ids.includes(service.clinic_id) &&
      service.status === "ativo"
    );
  });

  const dayNames = {
    monday: "Segunda-feira",
    tuesday: "Terça-feira",
    wednesday: "Quarta-feira",
    thursday: "Quinta-feira",
    friday: "Sexta-feira",
    saturday: "Sábado",
    sunday: "Domingo"
  };

  const handleInputChange = <K extends keyof ProfessionalFormState>(field: K, value: ProfessionalFormState[K]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validação do tipo de arquivo
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione apenas arquivos de imagem.');
      return;
    }

    // Validação do tamanho (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5MB.');
      return;
    }

    try {
      setUploadingPhoto(true);
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, photo_url: file_url }));
    } catch (error) {
      console.error('Erro ao fazer upload da foto:', error);
      alert('Erro ao fazer upload da foto. Tente novamente.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // New handler for services using toggle logic
  const handleServiceChange = (serviceId: string) => {
    setFormData(prev => {
      const currentServices = prev.services || [];
      const newServices = currentServices.includes(serviceId)
        ? currentServices.filter(id => id !== serviceId)
        : [...currentServices, serviceId];
      return { ...prev, services: newServices };
    });
  };

  const getServiceName = (serviceId: string) => {
    const service = allServices.find(s => s.id === serviceId);
    return service?.name || "Procedimento";
  };

  const handleDayToggle = (day: string, active: boolean) => {
    setFormData(prev => ({
      ...prev,
      work_hours: {
        ...prev.work_hours,
        [day]: {
          ...prev.work_hours[day],
          active: active
        }
      }
    }));
  };

  const handlePeriodChange = (
    day: string,
    periodIndex: number,
    field: keyof WorkPeriod,
    value: string
  ) => {
    setFormData(prev => {
      const newPeriods = [...prev.work_hours[day].periods];
      newPeriods[periodIndex] = { ...newPeriods[periodIndex], [field]: value };

      return {
        ...prev,
        work_hours: {
          ...prev.work_hours,
          [day]: {
            ...prev.work_hours[day],
            periods: newPeriods
          }
        }
      };
    });
  };

  const addPeriod = (day: string) => {
    setFormData(prev => ({
      ...prev,
      work_hours: {
        ...prev.work_hours,
        [day]: {
          ...prev.work_hours[day],
          periods: [...prev.work_hours[day].periods, { start: "08:00", end: "17:00" }]
        }
      }
    }));
  };

  const removePeriod = (day: string, periodIndex: number) => {
    if (formData.work_hours[day].periods.length <= 1) return;

    setFormData(prev => ({
      ...prev,
      work_hours: {
        ...prev.work_hours,
        [day]: {
          ...prev.work_hours[day],
          periods: prev.work_hours[day].periods.filter((_, index) => index !== periodIndex)
        }
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validações
    if (!formData.full_name.trim()) {
      alert("Nome completo é obrigatório");
      return;
    }
    if (!formData.specialty.trim()) {
      alert("Especialidade é obrigatória");
      return;
    }
    if (!formData.phone.trim()) {
      alert("Telefone é obrigatório");
      return;
    }
    if (!formData.email.trim()) {
      alert("Email é obrigatório");
      return;
    }
    if (formData.clinic_ids.length === 0) {
      alert("Selecione pelo menos uma clínica");
      return;
    }
    if (!formData.address?.state) { alert("Estado é obrigatório"); return; }
    if (!formData.address?.city) { alert("Cidade é obrigatória"); return; }
    if (!formData.address?.neighborhood?.trim()) { alert("Bairro é obrigatório"); return; }
    if (!formData.address?.street?.trim()) { alert("Endereço é obrigatório"); return; }
    if (!formData.address?.number?.trim()) { alert("Número é obrigatório"); return; }

    onSave({
      ...formData,
      commission_percentage: Number(formData.commission_percentage) || 0,
      professional_percentage: Number(formData.professional_percentage) || 0,
      valor_prestador: Number(formData.valor_prestador) || 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dados Pessoais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="w-5 h-5" />
            Dados Pessoais
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Foto do Profissional */}
          <div className="flex flex-col items-center gap-4 pb-4 border-b">
            <div className="relative">
              {formData.photo_url ? (
                <img
                  src={formData.photo_url}
                  alt="Foto do profissional"
                  className="w-32 h-32 rounded-full object-cover border-4 border-purple-100"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-100 to-purple-200 flex items-center justify-center">
                  <UserCheck className="w-16 h-16 text-purple-600" />
                </div>
              )}
              <label
                htmlFor="photo-upload"
                className="absolute bottom-0 right-0 bg-purple-600 hover:bg-purple-700 text-white rounded-full p-2 cursor-pointer shadow-lg transition-colors"
              >
                {uploadingPhoto ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <Upload className="w-5 h-5" />
                )}
              </label>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
                disabled={uploadingPhoto}
              />
            </div>
            <p className="text-sm text-slate-500 text-center">
              Clique no ícone para adicionar ou alterar a foto
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="full_name">Nome Completo *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => handleInputChange("full_name", e.target.value)}
                placeholder="Nome completo do profissional"
                required
              />
            </div>
            <div>
              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                value={formData.cpf}
                onChange={(e) => handleInputChange("cpf", e.target.value)}
                placeholder="000.000.000-00"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange("status", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                  <SelectItem value="ferias">Férias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dados Profissionais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5" />
            Dados Profissionais
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="specialty">Especialidade *</Label>
                <Input
                  id="specialty"
                  value={formData.specialty}
                  onChange={(e) => handleInputChange("specialty", e.target.value)}
                  placeholder="Ex: Cardiologia, Dermatologia"
                  required
                />
              </div>
              {formData.user_category === "profissional_medico" && (
                <>
                  <div>
                    <Label>Conselho Profissional</Label>
                    <Select
                      value={formData.conselho_profissional}
                      onValueChange={(value) => handleInputChange("conselho_profissional", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {["CRM","CRO","CRP","CREFITO","COREN","CREF","CFF","CFN","CFO","Outros"].map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="crm">Nº do Registro ({formData.conselho_profissional || "CRM/CRO/..."}) *</Label>
                    <Input
                      id="crm"
                      value={formData.crm}
                      onChange={(e) => handleInputChange("crm", e.target.value)}
                      placeholder="Ex: 123456-SP"
                    />
                  </div>
                </>
              )}
            </div>

            {formData.user_category === "profissional_medico" && (
              <div>
                <Label>Diploma / Certificado (PDF ou imagem)</Label>
                <div className="mt-1">
                  <label htmlFor="diploma-upload" className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 border-2 border-dashed border-slate-300 rounded-lg hover:border-purple-400 hover:bg-purple-50 transition-colors text-sm text-slate-600">
                    <Upload className="w-4 h-4" />
                    {formData.documentos?.length > 0 ? `${formData.documentos.length} documento(s) enviado(s)` : "Enviar diploma ou certificado"}
                  </label>
                  <input
                    id="diploma-upload"
                    type="file"
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const { file_url } = await base44.integrations.Core.UploadFile({ file });
                      setFormData(prev => ({
                        ...prev,
                        documentos: [...(prev.documentos || []), { tipo: "diploma", nome: file.name, url: file_url, data_upload: new Date().toISOString().split('T')[0] }]
                      }));
                    }}
                  />
                  {formData.documentos?.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {formData.documentos.map((doc, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 rounded px-3 py-1.5">
                          <span className="flex-1 truncate">{doc.nome}</span>
                          <button type="button" onClick={() => setFormData(prev => ({ ...prev, documentos: prev.documentos.filter((_, idx) => idx !== i) }))} className="text-red-500 hover:text-red-700">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Clínica - apenas para visão admin e apenas para recepção (seleção de 1 clínica) */}
      {!isClinicView && formData.user_category !== "profissional_medico" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Clínica *
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={formData.clinic_ids?.[0] || ""}
              onValueChange={(value) => setFormData(prev => ({ ...prev, clinic_ids: [value] }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a clínica..." />
              </SelectTrigger>
              <SelectContent>
                {allClinics.map((clinic) => (
                  <SelectItem key={clinic.id} value={clinic.id}>
                    {clinic.nickname || clinic.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {/* Contato e Acesso */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Contato e Acesso ao Sistema
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="phone">Telefone *</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                placeholder="(11) 99999-9999"
                required
              />
            </div>
            <div>
              <Label htmlFor="email">Email de Login *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="email@exemplo.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Senha de Acesso</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  placeholder={professional ? "••••••••" : "Senha para acesso"}
                  className="pl-10"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {professional 
                  ? "Deixe em branco para manter a senha atual" 
                  : "O profissional usará esta senha para acessar seu painel"
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Procedimentos - apenas para profissionais médicos e na visão de clínica */}
      {isClinicView && formData.user_category === "profissional_medico" && <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5" />
            Procedimentos que Realiza
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Popover open={openServicesPopover} onOpenChange={setOpenServicesPopover}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openServicesPopover}
                className="w-full justify-between"
              >
                Selecione os procedimentos...
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder="Buscar procedimento..." />
                <CommandList>
                  <CommandEmpty>
                    {formData.clinic_ids.length === 0 
                      ? "Selecione uma clínica primeiro" 
                      : "Nenhum procedimento encontrado"}
                  </CommandEmpty>
                  <CommandGroup>
                    {availableServices.map((service) => (
                      <CommandItem
                        key={service.id}
                        value={service.name}
                        onSelect={() => {
                          handleServiceChange(service.id);
                        }}
                      >
                        <Check
                          className={`mr-2 h-4 w-4 ${
                            formData.services.includes(service.id) ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        {service.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <div className="pt-2 flex flex-wrap gap-2">
            {formData.services.length === 0 ? (
              <p className="text-sm text-gray-500 px-1">Nenhum procedimento selecionado.</p>
            ) : (
              formData.services.map(serviceId => (
                <Badge key={serviceId} variant="secondary" className="flex items-center gap-1.5 py-1">
                  {getServiceName(serviceId)}
                  <button
                    type="button"
                    className="rounded-full hover:bg-black/10 p-0.5"
                    onClick={() => handleServiceChange(serviceId)}
                    aria-label={`Remover ${getServiceName(serviceId)}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))
            )}
          </div>
        </CardContent>
      </Card>}

      {/* Limite de pacientes por dia */}
      {formData.user_category === "profissional_medico" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5" />
              Limite de Atendimentos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex-1 max-w-xs">
                <Label htmlFor="max_patients">Máximo de pacientes por dia</Label>
                <Input
                  id="max_patients"
                  type="number"
                  min="0"
                  value={formData.max_patients_per_day}
                  onChange={(e) => handleInputChange("max_patients_per_day", parseInt(e.target.value) || 0)}
                  placeholder="0 = sem limite"
                />
                <p className="text-xs text-slate-500 mt-1">Use 0 para sem limite de agendamentos por dia.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Horários de Trabalho - apenas para profissionais médicos */}
      {formData.user_category === "profissional_medico" && <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Horários de Trabalho
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {Object.entries(dayNames).map(([dayKey, dayName]) => {
            const dayData = formData.work_hours[dayKey];
            return (
              <div key={dayKey} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={dayData.active}
                      onCheckedChange={(checked) => handleDayToggle(dayKey, checked === true)}
                    />
                    <Label className="text-base font-medium">{dayName}</Label>
                  </div>
                  {dayData.active && (
                    <Button type="button" variant="outline" size="sm" onClick={() => addPeriod(dayKey)}>
                      <Plus className="w-4 h-4 mr-1" /> Adicionar Período
                    </Button>
                  )}
                </div>
                {dayData.active && (
                  <div className="space-y-3">
                    {dayData.periods.map((period, periodIndex) => (
                      <div key={periodIndex} className="flex items-center gap-3 bg-gray-50 p-3 rounded">
                        <div className="flex items-center gap-2">
                          <Label className="text-sm">De:</Label>
                          <Input type="time" value={period.start} onChange={(e) => handlePeriodChange(dayKey, periodIndex, 'start', e.target.value)} className="w-32" />
                        </div>
                        <div className="flex items-center gap-2">
                          <Label className="text-sm">Até:</Label>
                          <Input type="time" value={period.end} onChange={(e) => handlePeriodChange(dayKey, periodIndex, 'end', e.target.value)} className="w-32" />
                        </div>
                        {dayData.periods.length > 1 && (
                          <Button type="button" variant="outline" size="sm" onClick={() => removePeriod(dayKey, periodIndex)} className="text-red-600 hover:text-red-700">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>}



      {/* Endereço */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Endereço
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="prof_zip_code">CEP</Label>
              <Input
                id="prof_zip_code"
                value={formData.address?.zip_code || ""}
                onChange={(e) => handleZipCodeChange(e.target.value)}
                placeholder="00000-000"
                maxLength={9}
              />
            </div>
            <div>
              <Label htmlFor="prof_street">Endereço *</Label>
              <Input
                id="prof_street"
                value={formData.address?.street || ""}
                onChange={(e) => handleAddressChange("street", e.target.value)}
                placeholder="Rua das Flores"
                required
              />
            </div>
            <div>
              <Label htmlFor="prof_number">Número *</Label>
              <Input
                id="prof_number"
                value={formData.address?.number || ""}
                onChange={(e) => handleAddressChange("number", e.target.value)}
                placeholder="123"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>Estado *</Label>
              <Select value={formData.address?.state || ""} onValueChange={handleStateChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o estado" />
                </SelectTrigger>
                <SelectContent>
                  {BRAZILIAN_STATES.map((s) => (
                    <SelectItem key={s.abbr} value={s.abbr}>{s.name} ({s.abbr})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Cidade *</Label>
              <Select
                value={formData.address?.city || ""}
                onValueChange={(value) => handleAddressChange("city", value)}
                disabled={!formData.address?.state || loadingCities}
              >
                <SelectTrigger>
                  <SelectValue placeholder={loadingCities ? "Carregando..." : "Selecione a cidade"} />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="prof_neighborhood">Bairro *</Label>
              <Input
                id="prof_neighborhood"
                value={formData.address?.neighborhood || ""}
                onChange={(e) => handleAddressChange("neighborhood", e.target.value)}
                placeholder="Centro"
                required
              />
            </div>
            <div>
              <Label htmlFor="prof_complement">Complemento</Label>
              <Input
                id="prof_complement"
                value={formData.address?.complement || ""}
                onChange={(e) => handleAddressChange("complement", e.target.value)}
                placeholder="Sala 101, Bloco A"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Buttons */}
      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-purple-600 to-purple-700">
          <Save className="w-4 h-4 mr-2" />
          {professional ? "Atualizar" : "Salvar"} Profissional
        </Button>
      </div>
    </form>
  );
}