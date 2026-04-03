import { useState, useEffect, type FormEvent } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { UserPlus, AlertCircle, ArrowLeft, Loader2, CheckCircle, Phone, MapPin, Users, Building2 } from "lucide-react";
import { Patient } from "@/entities/Patient";
import { Clinic } from "@/entities/Clinic";
import { createPageUrl } from "@/utils";

/**
 * Opcional: força uma única clínica no cadastro público (útil se houver várias no banco).
 * Sem isso, o sistema usa uma clínica só automaticamente ou pede para escolher a unidade.
 */
const FORCED_REGISTRATION_CLINIC_ID = (import.meta.env.VITE_PACIENTE_CADASTRO_CLINIC_ID || "").trim();

type ClinicListRow = {
  id: string;
  name?: string;
  nickname?: string;
  status?: string;
};

type AddressForm = {
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
};

type EmergencyContactForm = {
  name: string;
  phone: string;
  relationship: string;
};

type PatientRegistrationForm = {
  full_name: string;
  cpf: string;
  birth_date: string;
  gender: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  medical_notes: string;
  clinic_id: string;
  address: AddressForm;
  emergency_contact: EmergencyContactForm;
};

function clinicsEligibleForPublicSignup(list: ClinicListRow[] | null | undefined): ClinicListRow[] {
  if (!list?.length) return [];
  const blocked = new Set(["inativo", "inactive", "cancelado", "inativa", "cancelada"]);
  const eligible = list.filter((c) => {
    const s = String(c.status ?? "").toLowerCase().trim();
    if (!s) return true;
    return !blocked.has(s);
  });
  return eligible.length ? eligible : [...list];
}

export default function CadastroPacientePage() {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState<PatientRegistrationForm>({
    full_name: "",
    cpf: "",
    birth_date: "",
    gender: "",
    phone: "",
    whatsapp_number: "",
    email: "",
    medical_notes: "",
    clinic_id: "",
    address: {
      street: "",
      number: "",
      complement: "",
      neighborhood: "",
      city: "",
      state: "",
      zip_code: ""
    },
    emergency_contact: {
      name: "",
      phone: "",
      relationship: ""
    }
  });
  const [clinic, setClinic] = useState<ClinicListRow | null>(null);
  /** Clínica efetiva do cadastro (pública: auto, escolha do visitante ou variável de ambiente). */
  const [effectiveClinicId, setEffectiveClinicId] = useState("");
  const [clinicOptions, setClinicOptions] = useState<ClinicListRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingClinic, setLoadingClinic] = useState(true);
  const [loadingCep, setLoadingCep] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [clinicConfigError, setClinicConfigError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    bootstrapPublicRegistration();
  }, []);

  const applyClinicChoice = (id: string, options: ClinicListRow[]) => {
    const row = options.find((c) => c.id === id);
    if (!row) return;
    setEffectiveClinicId(id);
    setClinic(row);
    setFormData((prev) => ({ ...prev, clinic_id: id }));
  };

  const bootstrapPublicRegistration = async () => {
    setClinicConfigError("");
    setClinicOptions([]);

    if (FORCED_REGISTRATION_CLINIC_ID) {
      try {
        const clinicData = (await Clinic.filter({ id: FORCED_REGISTRATION_CLINIC_ID })) as ClinicListRow[];
        if (clinicData.length > 0) {
          applyClinicChoice(FORCED_REGISTRATION_CLINIC_ID, clinicData);
        } else {
          setClinicConfigError(
            "Clínica configurada (VITE_PACIENTE_CADASTRO_CLINIC_ID) não foi encontrada no banco. Confira o id em clinics."
          );
        }
      } catch (err: unknown) {
        console.error("Erro ao carregar clínica:", err);
        setClinicConfigError("Não foi possível carregar os dados da clínica.");
      }
      setLoadingClinic(false);
      return;
    }

    try {
      const all = (await Clinic.list()) as ClinicListRow[];
      let options = clinicsEligibleForPublicSignup(all);
      options = [...options].sort((a, b) =>
        (a.name || a.nickname || "").localeCompare(b.name || b.nickname || "", "pt-BR")
      );

      if (!options.length) {
        setClinicConfigError(
          "Não há clínicas cadastradas. Cadastre ao menos uma clínica no sistema para permitir o autoatendimento."
        );
        setLoadingClinic(false);
        return;
      }

      const queryClinicId = (searchParams.get("clinic") || "").trim();
      if (queryClinicId && options.some((c) => c.id === queryClinicId)) {
        applyClinicChoice(queryClinicId, options);
        setClinicOptions(options.length > 1 ? options : []);
        setLoadingClinic(false);
        return;
      }

      if (options.length === 1) {
        applyClinicChoice(options[0].id, options);
        setLoadingClinic(false);
        return;
      }

      setClinicOptions(options);
      setEffectiveClinicId("");
      setClinic(null);
    } catch (err: unknown) {
      console.error("Erro ao listar clínicas:", err);
      setClinicConfigError(
        "Não foi possível carregar as clínicas. Verifique a conexão ou as permissões (RLS) para leitura anônima de clinics no Supabase."
      );
    }
    setLoadingClinic(false);
  };

  const handleRegistrationClinicChange = (id: string) => {
    applyClinicChoice(id, clinicOptions);
    setError("");
  };

  const handleInputChange = (field: keyof PatientRegistrationForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleAddressChange = (field: keyof AddressForm, value: string) => {
    setFormData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        [field]: value
      }
    }));
  };

  const handleEmergencyContactChange = (field: keyof EmergencyContactForm, value: string) => {
    setFormData(prev => ({
      ...prev,
      emergency_contact: {
        ...prev.emergency_contact,
        [field]: value
      }
    }));
  };

  const cleanCPF = (cpf: string) => {
    return cpf.replace(/\D/g, '');
  };

  const formatCPF = (cpf: string) => {
    const cleaned = cleanCPF(cpf);
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6) return `${cleaned.slice(0, 3)}.${cleaned.slice(3)}`;
    if (cleaned.length <= 9) return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6)}`;
    return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9, 11)}`;
  };

  const handleCPFChange = (value: string) => {
    const formatted = formatCPF(value);
    handleInputChange("cpf", formatted);
  };

  const handleCepChange = async (cep: string) => {
    const cleanCep = cep.replace(/\D/g, '');
    
    let formattedCep = cleanCep;
    if (cleanCep.length > 5) {
      formattedCep = cleanCep.slice(0, 5) + '-' + cleanCep.slice(5, 8);
    }
    
    handleAddressChange("zip_code", formattedCep);
    
    if (cleanCep.length === 8) {
      setLoadingCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = (await response.json()) as {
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
              zip_code: formattedCep,
              street: data.logradouro || "",
              neighborhood: data.bairro || "",
              city: data.localidade || "",
              state: data.uf || ""
            }
          }));
        }
      } catch (error: unknown) {
        console.error("Erro ao buscar CEP:", error);
      }
      setLoadingCep(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!effectiveClinicId) {
      setError(
        clinicOptions.length > 1
          ? "Selecione a unidade / clínica em que deseja se cadastrar."
          : "Cadastro indisponível no momento. Tente novamente em instantes."
      );
      setLoading(false);
      return;
    }

    if (!formData.full_name || !formData.cpf || !formData.phone) {
      setError("Por favor, preencha todos os campos obrigatórios.");
      setLoading(false);
      return;
    }

    const cleanedCPF = cleanCPF(formData.cpf);
    if (cleanedCPF.length !== 11) {
      setError("CPF inválido. Digite os 11 dígitos.");
      setLoading(false);
      return;
    }

    try {
      const existingPatients = (await Patient.filter({ clinic_id: effectiveClinicId })) as {
        cpf?: string;
      }[];
      const cpfExists = existingPatients.some((p) => cleanCPF(p.cpf || "") === cleanedCPF);

      if (cpfExists) {
        setError("Já existe um cadastro com este CPF nesta clínica. Use a opção de login.");
        setLoading(false);
        return;
      }

      await Patient.create({
        ...formData,
        clinic_id: effectiveClinicId,
        status: "ativo"
      });

      setSuccess(true);

      setTimeout(() => {
        navigate(createPageUrl("AcessoPaciente"));
      }, 2000);

    } catch (err: unknown) {
      console.error("Erro ao cadastrar:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Ocorreu um erro ao cadastrar: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 flex items-center justify-center p-4">
        <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur w-full max-w-md">
          <CardContent className="pt-8 pb-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Cadastro realizado!</h2>
            <p className="text-gray-600 mb-4">
              Seu cadastro foi criado com sucesso. Você será redirecionado para a tela de login.
            </p>
            <p className="text-sm text-[#007066]">
              Use seu CPF para acessar o portal.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 py-8 px-4">
      <div className="w-full max-w-3xl mx-auto">
        <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur">
          <CardHeader className="text-center pb-6">
            {clinicConfigError && (
              <Alert variant="destructive" className="mb-4 text-left">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{clinicConfigError}</AlertDescription>
              </Alert>
            )}
            <Link to={createPageUrl("AcessoPaciente")} className="inline-flex items-center text-[#007066] hover:text-[#005a52] mb-4">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Voltar ao login
            </Link>
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
              alt="MED Corporate" 
              className="w-20 h-20 object-contain mx-auto mb-4"
            />
            <CardTitle className="text-2xl font-bold text-gray-900 mb-2">
              Criar Conta
            </CardTitle>
            <p className="text-gray-500 text-sm">
              Cadastro público — sem login. Preencha seus dados para criar sua conta.
            </p>
            {clinic && (
              <div className="mt-4 p-3 bg-emerald-50 rounded-lg border border-[#007066]/30">
                <p className="text-sm text-[#007066]">
                  <span className="font-medium">Unidade:</span> {clinic.name || clinic.nickname || "Clínica"}
                </p>
              </div>
            )}
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {clinicOptions.length > 1 && (
                <Card className="border shadow-sm border-[#007066]/30 bg-emerald-50/40">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Onde deseja se cadastrar? *
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Label htmlFor="registration_clinic" className="sr-only">
                      Unidade ou clínica
                    </Label>
                    <Select
                      value={effectiveClinicId || undefined}
                      onValueChange={handleRegistrationClinicChange}
                      required
                    >
                      <SelectTrigger id="registration_clinic" className="bg-white">
                        <SelectValue placeholder="Selecione a unidade" />
                      </SelectTrigger>
                      <SelectContent>
                        {clinicOptions.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name || c.nickname || c.id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-slate-500 mt-2">
                      O CPF é único por clínica. Se você já se cadastrou em outra unidade, use o login normalmente.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Dados Pessoais */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Dados Pessoais
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="full_name">Nome Completo *</Label>
                    <Input
                      id="full_name"
                      type="text"
                      placeholder="Seu nome completo"
                      value={formData.full_name}
                      onChange={(e) => handleInputChange("full_name", e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cpf">CPF (será seu login) *</Label>
                      <Input
                        id="cpf"
                        type="text"
                        placeholder="000.000.000-00"
                        value={formData.cpf}
                        onChange={(e) => handleCPFChange(e.target.value)}
                        maxLength={14}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="birth_date">Data de Nascimento</Label>
                      <Input
                        id="birth_date"
                        type="date"
                        value={formData.birth_date}
                        onChange={(e) => handleInputChange("birth_date", e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="gender">Gênero</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => handleInputChange("gender", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o gênero" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="masculino">Masculino</SelectItem>
                        <SelectItem value="feminino">Feminino</SelectItem>
                        <SelectItem value="outro">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Contato */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Contato
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="phone">Telefone *</Label>
                      <Input
                        id="phone"
                        type="text"
                        placeholder="(00) 00000-0000"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="whatsapp_number">WhatsApp</Label>
                      <Input
                        id="whatsapp_number"
                        type="text"
                        placeholder="(00) 00000-0000"
                        value={formData.whatsapp_number}
                        onChange={(e) => handleInputChange("whatsapp_number", e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Endereço */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Endereço
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="zip_code">CEP</Label>
                      <div className="relative">
                        <Input
                          id="zip_code"
                          value={formData.address.zip_code}
                          onChange={(e) => handleCepChange(e.target.value)}
                          placeholder="00000-000"
                          maxLength={9}
                        />
                        {loadingCep && (
                          <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Digite o CEP para preencher automaticamente</p>
                    </div>
                    <div>
                      <Label htmlFor="street">Rua</Label>
                      <Input
                        id="street"
                        value={formData.address.street}
                        onChange={(e) => handleAddressChange("street", e.target.value)}
                        placeholder="Rua das Flores"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="number">Número</Label>
                      <Input
                        id="number"
                        value={formData.address.number}
                        onChange={(e) => handleAddressChange("number", e.target.value)}
                        placeholder="123"
                      />
                    </div>
                    <div>
                      <Label htmlFor="complement">Complemento</Label>
                      <Input
                        id="complement"
                        value={formData.address.complement}
                        onChange={(e) => handleAddressChange("complement", e.target.value)}
                        placeholder="Apto 101"
                      />
                    </div>
                    <div>
                      <Label htmlFor="neighborhood">Bairro</Label>
                      <Input
                        id="neighborhood"
                        value={formData.address.neighborhood}
                        onChange={(e) => handleAddressChange("neighborhood", e.target.value)}
                        placeholder="Centro"
                      />
                    </div>
                    <div>
                      <Label htmlFor="city">Cidade</Label>
                      <Input
                        id="city"
                        value={formData.address.city}
                        onChange={(e) => handleAddressChange("city", e.target.value)}
                        placeholder="São Paulo"
                      />
                    </div>
                  </div>
                  <div className="w-24">
                    <Label htmlFor="state">Estado</Label>
                    <Input
                      id="state"
                      value={formData.address.state}
                      onChange={(e) => handleAddressChange("state", e.target.value)}
                      placeholder="SP"
                      maxLength={2}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Contato de Emergência */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Contato de Emergência</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="emergency_name">Nome</Label>
                      <Input
                        id="emergency_name"
                        value={formData.emergency_contact.name}
                        onChange={(e) => handleEmergencyContactChange("name", e.target.value)}
                        placeholder="Nome do contato"
                      />
                    </div>
                    <div>
                      <Label htmlFor="emergency_phone">Telefone</Label>
                      <Input
                        id="emergency_phone"
                        value={formData.emergency_contact.phone}
                        onChange={(e) => handleEmergencyContactChange("phone", e.target.value)}
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                    <div>
                      <Label htmlFor="emergency_relationship">Parentesco</Label>
                      <Input
                        id="emergency_relationship"
                        value={formData.emergency_contact.relationship}
                        onChange={(e) => handleEmergencyContactChange("relationship", e.target.value)}
                        placeholder="Ex: Mãe, Pai, Cônjuge"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Observações Médicas */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Observações Médicas</CardTitle>
                </CardHeader>
                <CardContent>
                  <Label htmlFor="medical_notes">Observações</Label>
                  <Textarea
                    id="medical_notes"
                    value={formData.medical_notes}
                    onChange={(e) => handleInputChange("medical_notes", e.target.value)}
                    placeholder="Alergias, medicamentos em uso, observações importantes..."
                    className="h-24"
                  />
                </CardContent>
              </Card>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] text-white font-medium shadow-lg"
                disabled={
                  loading ||
                  loadingClinic ||
                  !effectiveClinicId ||
                  !!clinicConfigError
                }
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Cadastrando...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5 mr-2" />
                    Criar minha conta
                  </>
                )}
              </Button>
            </form>

            <p className="text-xs text-gray-500 text-center mt-4">
              Ao se cadastrar, você concorda com os termos de uso e política de privacidade.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}