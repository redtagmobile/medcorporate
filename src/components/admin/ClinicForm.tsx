import React, { useState, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, MapPin, DollarSign, Save, X, User, Mail, Lock, Globe, Instagram, FileText, FolderOpen, Phone } from "lucide-react";

const BRAZILIAN_STATES = [
  { name: "Acre", abbr: "AC" },
  { name: "Alagoas", abbr: "AL" },
  { name: "Amapá", abbr: "AP" },
  { name: "Amazonas", abbr: "AM" },
  { name: "Bahia", abbr: "BA" },
  { name: "Ceará", abbr: "CE" },
  { name: "Distrito Federal", abbr: "DF" },
  { name: "Espírito Santo", abbr: "ES" },
  { name: "Goiás", abbr: "GO" },
  { name: "Maranhão", abbr: "MA" },
  { name: "Mato Grosso", abbr: "MT" },
  { name: "Mato Grosso do Sul", abbr: "MS" },
  { name: "Minas Gerais", abbr: "MG" },
  { name: "Pará", abbr: "PA" },
  { name: "Paraíba", abbr: "PB" },
  { name: "Paraná", abbr: "PR" },
  { name: "Pernambuco", abbr: "PE" },
  { name: "Piauí", abbr: "PI" },
  { name: "Rio de Janeiro", abbr: "RJ" },
  { name: "Rio Grande do Norte", abbr: "RN" },
  { name: "Rio Grande do Sul", abbr: "RS" },
  { name: "Rondônia", abbr: "RO" },
  { name: "Roraima", abbr: "RR" },
  { name: "Santa Catarina", abbr: "SC" },
  { name: "São Paulo", abbr: "SP" },
  { name: "Sergipe", abbr: "SE" },
  { name: "Tocantins", abbr: "TO" }
];

export type ClinicFormState = {
  name: string;
  nickname: string;
  cnpj: string;
  phone: string;
  phone2: string;
  email: string;
  credentialing_date: string;
  state_name: string;
  state_abbr: string;
  zip_code: string;
  address: string;
  address_number: string;
  neighborhood: string;
  city: string;
  address_complement: string;
  instagram_url: string;
  website_url: string;
  contract_url: string;
  documents_url: string;
  notes: string;
  subscription_plan: string;
  subscription_start_date: string;
  subscription_end_date: string;
  subscription_status: string;
  billing_cycle: string;
  monthly_price: string;
  next_payment_date: string;
  payment_method: string;
  auto_renewal: boolean;
  status: string;
  admin_email: string;
  admin_full_name: string;
  admin_password: string;
  new_admin_email: string;
  new_admin_password: string;
};

type ClinicFormProps = {
  clinic?: Partial<ClinicFormState> & { id?: string } | null;
  onSave: (data: ClinicFormState) => void;
  onCancel: () => void;
};

type IbgeMunicipio = { nome: string };

type ViaCepResponse = {
  erro?: boolean;
  uf?: string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
};

export default function ClinicForm({ clinic, onSave, onCancel }: ClinicFormProps) {
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const [formData, setFormData] = useState<ClinicFormState>({
    name: clinic?.name || "",
    nickname: clinic?.nickname || "",
    cnpj: clinic?.cnpj || "",
    phone: clinic?.phone || "",
    phone2: clinic?.phone2 || "",
    email: clinic?.email || "",
    credentialing_date: clinic?.credentialing_date || new Date().toISOString().split('T')[0],
    state_name: clinic?.state_name || "",
    state_abbr: clinic?.state_abbr || "",
    zip_code: clinic?.zip_code || "",
    address: clinic?.address || "",
    address_number: clinic?.address_number || "",
    neighborhood: clinic?.neighborhood || "",
    city: clinic?.city || "",
    address_complement: clinic?.address_complement || "",
    instagram_url: clinic?.instagram_url || "",
    website_url: clinic?.website_url || "",
    contract_url: clinic?.contract_url || "",
    documents_url: clinic?.documents_url || "",
    notes: clinic?.notes || "",
    subscription_plan: clinic?.subscription_plan || "basic",
    subscription_start_date: clinic?.subscription_start_date || "",
    subscription_end_date: clinic?.subscription_end_date || "",
    subscription_status: clinic?.subscription_status || "ativo",
    billing_cycle: clinic?.billing_cycle || "mensal",
    monthly_price:
      clinic?.monthly_price !== undefined && clinic?.monthly_price !== null
        ? String(clinic.monthly_price)
        : "",
    next_payment_date: clinic?.next_payment_date || "",
    payment_method: clinic?.payment_method || "boleto",
    auto_renewal: clinic?.auto_renewal !== undefined ? clinic.auto_renewal : true,
    status: clinic?.status || "active",
    // Dados do usuário administrador da clínica
    admin_email: clinic?.admin_email || "",
    admin_full_name: clinic?.admin_full_name || "",
    admin_password: "",
    new_admin_email: "",
    new_admin_password: ""
  });

  const handleInputChange = <K extends keyof ClinicFormState>(
    field: K,
    value: ClinicFormState[K]
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleZipCodeChange = async (zipCode: string) => {
    const cleanZip = zipCode.replace(/\D/g, '');
    handleInputChange("zip_code", zipCode);
    
    if (cleanZip.length === 8) {
      try {
        const response = await fetch(
          `https://viacep.com.br/ws/${cleanZip}/json/`
        );
        const data = (await response.json()) as ViaCepResponse;
        
        if (!data.erro) {
          const state = BRAZILIAN_STATES.find(s => s.abbr === data.uf);
          if (state) {
            setFormData((prev) => ({
              ...prev,
              address: data.logradouro || prev.address,
              neighborhood: data.bairro || prev.neighborhood,
              city: data.localidade || prev.city,
              state_abbr: state.abbr,
              state_name: state.name,
            }));
            
            // Load cities for the state
            setLoadingCities(true);
            const citiesResponse = await fetch(
              `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${data.uf}/municipios?orderBy=nome`
            );
            const citiesData = (await citiesResponse.json()) as IbgeMunicipio[];
            setCities(citiesData.map((city) => city.nome));
            setLoadingCities(false);
          }
        }
      } catch (error) {
        console.error("Erro ao buscar CEP:", error);
      }
    }
  };

  const handleStateChange = async (abbr: string) => {
    const state = BRAZILIAN_STATES.find(s => s.abbr === abbr);
    if (state) {
      setFormData(prev => ({
        ...prev,
        state_abbr: state.abbr,
        state_name: state.name,
        city: "" // Reset city when state changes
      }));
      
      // Fetch cities from IBGE API
      setLoadingCities(true);
      try {
        const response = await fetch(
          `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${abbr}/municipios?orderBy=nome`
        );
        const data = (await response.json()) as IbgeMunicipio[];
        setCities(data.map((city) => city.nome));
      } catch (error) {
        console.error("Erro ao carregar cidades:", error);
        setCities([]);
      }
      setLoadingCities(false);
    }
  };

  // Load cities if state is already selected (editing)
  useEffect(() => {
    if (formData.state_abbr) {
      const loadCities = async () => {
        setLoadingCities(true);
        try {
          const response = await fetch(
            `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${formData.state_abbr}/municipios?orderBy=nome`
          );
          const data = (await response.json()) as IbgeMunicipio[];
          setCities(data.map((city) => city.nome));
        } catch (error) {
          console.error("Erro ao carregar cidades:", error);
          setCities([]);
        }
        setLoadingCities(false);
      };
      loadCities();
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formData.state_abbr) { alert("Estado é obrigatório"); return; }
    if (!formData.city) { alert("Cidade é obrigatória"); return; }
    if (!formData.neighborhood.trim()) { alert("Bairro é obrigatório"); return; }
    if (!formData.address.trim()) { alert("Endereço é obrigatório"); return; }
    if (!formData.address_number.trim()) { alert("Número é obrigatório"); return; }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dados Básicos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Dados da Clínica
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Razão Social *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Ex: Clínica São José LTDA"
                required
              />
            </div>
            <div>
              <Label htmlFor="nickname">Nome Fantasia</Label>
              <Input
                id="nickname"
                value={formData.nickname}
                onChange={(e) => handleInputChange("nickname", e.target.value)}
                placeholder="Ex: Clínica São José"
              />
            </div>
            <div>
              <Label htmlFor="cnpj">CNPJ/CPF *</Label>
              <Input
                id="cnpj"
                value={formData.cnpj}
                onChange={(e) => handleInputChange("cnpj", e.target.value)}
                placeholder="00.000.000/0000-00 ou 000.000.000-00"
                required
              />
            </div>
            <div>
              <Label htmlFor="email">Email da Clínica *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="contato@clinica.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="phone">Telefone 1 *</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="(11) 99999-9999"
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="phone2">Telefone 2</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="phone2"
                  value={formData.phone2}
                  onChange={(e) => handleInputChange("phone2", e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="credentialing_date">Data de Credenciamento</Label>
              <Input
                id="credentialing_date"
                type="date"
                value={formData.credentialing_date}
                onChange={(e) => handleInputChange("credentialing_date", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Endereço */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Localização
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="zip_code">CEP</Label>
              <Input
                id="zip_code"
                value={formData.zip_code}
                onChange={(e) => handleZipCodeChange(e.target.value)}
                placeholder="00000-000"
                maxLength={9}
              />
            </div>
            <div>
              <Label htmlFor="address">Endereço *</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => handleInputChange("address", e.target.value)}
                placeholder="Rua das Flores"
                required
              />
            </div>
            <div>
              <Label htmlFor="address_number">Número *</Label>
              <Input
                id="address_number"
                value={formData.address_number}
                onChange={(e) => handleInputChange("address_number", e.target.value)}
                placeholder="123"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>Estado *</Label>
              <Select
                value={formData.state_abbr}
                onValueChange={handleStateChange}
                required
              >
                <SelectTrigger className={!formData.state_abbr ? "border-slate-300" : ""}>
                  <SelectValue placeholder="Selecione o estado" />
                </SelectTrigger>
                <SelectContent>
                  {BRAZILIAN_STATES.map((state) => (
                    <SelectItem key={state.abbr} value={state.abbr}>
                      {state.name} ({state.abbr})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Cidade *</Label>
              <Select
                value={formData.city}
                onValueChange={(value) => handleInputChange("city", value)}
                disabled={!formData.state_abbr || loadingCities}
                required
              >
                <SelectTrigger className={!formData.city ? "border-slate-300" : ""}>
                  <SelectValue placeholder={loadingCities ? "Carregando..." : "Selecione a cidade"} />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="neighborhood">Bairro *</Label>
              <Input
                id="neighborhood"
                value={formData.neighborhood}
                onChange={(e) => handleInputChange("neighborhood", e.target.value)}
                placeholder="Centro"
                required
              />
            </div>
            <div>
              <Label htmlFor="address_complement">Complemento</Label>
              <Input
                id="address_complement"
                value={formData.address_complement}
                onChange={(e) => handleInputChange("address_complement", e.target.value)}
                placeholder="Sala 101, Bloco A"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Links Externos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Links e Documentos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="instagram_url">Instagram</Label>
              <div className="relative">
                <Instagram className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="instagram_url"
                  value={formData.instagram_url}
                  onChange={(e) => handleInputChange("instagram_url", e.target.value)}
                  placeholder="https://instagram.com/clinica"
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="website_url">Site</Label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="website_url"
                  value={formData.website_url}
                  onChange={(e) => handleInputChange("website_url", e.target.value)}
                  placeholder="https://www.clinica.com.br"
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="contract_url">Contrato (ZapSign)</Label>
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="contract_url"
                  value={formData.contract_url}
                  onChange={(e) => handleInputChange("contract_url", e.target.value)}
                  placeholder="https://zapsign.com.br/..."
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="documents_url">Documentos (Google Drive)</Label>
              <div className="relative">
                <FolderOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="documents_url"
                  value={formData.documents_url}
                  onChange={(e) => handleInputChange("documents_url", e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Convidar Administrador da Clínica */}
      {!clinic && (
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <User className="w-5 h-5" />
              Criar Administrador da Clínica
            </CardTitle>
            <p className="text-sm text-blue-600">
              Crie o usuário que terá acesso ao painel da clínica.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="admin_full_name">Nome Completo *</Label>
                <Input
                  id="admin_full_name"
                  value={formData.admin_full_name}
                  onChange={(e) => handleInputChange("admin_full_name", e.target.value)}
                  placeholder="Ex: Dr. João da Silva"
                  required
                />
              </div>
              <div>
                <Label htmlFor="admin_email">Email de Login *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    id="admin_email"
                    type="email"
                    value={formData.admin_email}
                    onChange={(e) => handleInputChange("admin_email", e.target.value)}
                    placeholder="admin@clinica.com"
                    required
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="admin_password">Senha de Acesso *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    id="admin_password"
                    type="password"
                    value={formData.admin_password}
                    onChange={(e) => handleInputChange("admin_password", e.target.value)}
                    placeholder="Defina uma senha"
                    required
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Alterar Administrador da Clínica (for editing) */}
      {clinic && (
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <User className="w-5 h-5" />
              Alterar Administrador da Clínica
            </CardTitle>
            <p className="text-sm text-orange-600">
              Preencha apenas os campos que deseja alterar. Deixe em branco para manter os dados atuais.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="new_admin_email">Novo Email de Login</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    id="new_admin_email"
                    type="email"
                    value={formData.new_admin_email}
                    onChange={(e) => handleInputChange("new_admin_email", e.target.value)}
                    placeholder={formData.admin_email || "Email atual do admin"}
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="new_admin_password">Nova Senha de Acesso</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    id="new_admin_password"
                    type="password"
                    value={formData.new_admin_password}
                    onChange={(e) => handleInputChange("new_admin_password", e.target.value)}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assinatura e Faturamento */}
      <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-800">
            <DollarSign className="w-5 h-5" />
            Assinatura e Faturamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Plano de Assinatura</Label>
              <Select
                value={formData.subscription_plan}
                onValueChange={(value) => handleInputChange("subscription_plan", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Básico</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Ciclo de Cobrança</Label>
              <Select
                value={formData.billing_cycle}
                onValueChange={(value) => handleInputChange("billing_cycle", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                  <SelectItem value="semestral">Semestral</SelectItem>
                  <SelectItem value="anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="monthly_price">Valor Mensal (R$)</Label>
              <Input
                id="monthly_price"
                type="number"
                step="0.01"
                value={formData.monthly_price}
                onChange={(e) => handleInputChange("monthly_price", e.target.value)}
                placeholder="199.00"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="subscription_start_date">Data de Início</Label>
              <Input
                id="subscription_start_date"
                type="date"
                value={formData.subscription_start_date}
                onChange={(e) => handleInputChange("subscription_start_date", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="subscription_end_date">Data de Vencimento</Label>
              <Input
                id="subscription_end_date"
                type="date"
                value={formData.subscription_end_date}
                onChange={(e) => handleInputChange("subscription_end_date", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="next_payment_date">Próximo Pagamento</Label>
              <Input
                id="next_payment_date"
                type="date"
                value={formData.next_payment_date}
                onChange={(e) => handleInputChange("next_payment_date", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Status da Assinatura</Label>
              <Select
                value={formData.subscription_status}
                onValueChange={(value) => handleInputChange("subscription_status", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="vencido">Vencido</SelectItem>
                  <SelectItem value="suspenso">Suspenso</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Método de Pagamento</Label>
              <Select
                value={formData.payment_method}
                onValueChange={(value) => handleInputChange("payment_method", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="boleto">Boleto</SelectItem>
                  <SelectItem value="cartao">Cartão</SelectItem>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status Geral</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange("status", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Ativa</SelectItem>
                  <SelectItem value="inactive">Inativa</SelectItem>
                  <SelectItem value="suspended">Suspensa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Observações */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Observações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => handleInputChange("notes", e.target.value)}
            placeholder="Anotações sobre a clínica..."
            className="min-h-[100px]"
          />
        </CardContent>
      </Card>

      {/* Buttons */}
      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700">
          <Save className="w-4 h-4 mr-2" />
          {clinic ? "Atualizar" : "Criar"} Clínica
        </Button>
      </div>
    </form>
  );
}