import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, MapPin, Phone, Save, X, Loader2 } from "lucide-react";

export type PatientAddress = {
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
};

export type PatientEmergencyContact = {
  name: string;
  phone: string;
  relationship: string;
};

export type PatientFormState = {
  full_name: string;
  cpf: string;
  birth_date: string;
  gender: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  status: string;
  medical_notes: string;
  address: PatientAddress;
  emergency_contact: PatientEmergencyContact;
};

type PatientPartial = Partial<Omit<PatientFormState, "address" | "emergency_contact">> & {
  address?: Partial<PatientAddress>;
  emergency_contact?: Partial<PatientEmergencyContact>;
};

type PatientFormProps = {
  patient?: PatientPartial | null;
  onSave: (data: PatientFormState) => void;
  onCancel: () => void;
};

export default function PatientForm({ patient, onSave, onCancel }: PatientFormProps) {
  const [formData, setFormData] = useState<PatientFormState>({
    full_name: patient?.full_name || "",
    cpf: patient?.cpf || "",
    birth_date: patient?.birth_date || "",
    gender: patient?.gender || "",
    phone: patient?.phone || "",
    whatsapp_number: patient?.whatsapp_number || "",
    email: patient?.email || "",
    status: patient?.status || "ativo",
    medical_notes: patient?.medical_notes || "",
    address: {
      street: patient?.address?.street || "",
      number: patient?.address?.number || "",
      complement: patient?.address?.complement || "",
      neighborhood: patient?.address?.neighborhood || "",
      city: patient?.address?.city || "",
      state: patient?.address?.state || "",
      zip_code: patient?.address?.zip_code || "",
    },
    emergency_contact: {
      name: patient?.emergency_contact?.name || "",
      phone: patient?.emergency_contact?.phone || "",
      relationship: patient?.emergency_contact?.relationship || "",
    },
  });

  const handleInputChange = <K extends keyof PatientFormState>(field: K, value: PatientFormState[K]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAddressChange = (field: keyof PatientAddress, value: string) => {
    setFormData((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [field]: value,
      },
    }));
  };

  const handleEmergencyContactChange = (field: keyof PatientEmergencyContact, value: string) => {
    setFormData((prev) => ({
      ...prev,
      emergency_contact: {
        ...prev.emergency_contact,
        [field]: value,
      },
    }));
  };

  const [loadingCep, setLoadingCep] = useState(false);

  const handleCepChange = async (cep: string) => {
    const cleanCep = cep.replace(/\D/g, "");

    let formattedCep = cleanCep;
    if (cleanCep.length > 5) {
      formattedCep = cleanCep.slice(0, 5) + "-" + cleanCep.slice(5, 8);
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
          setFormData((prev) => ({
            ...prev,
            address: {
              ...prev.address,
              zip_code: formattedCep,
              street: data.logradouro || "",
              neighborhood: data.bairro || "",
              city: data.localidade || "",
              state: data.uf || "",
            },
          }));
        }
      } catch (error) {
        console.error("Erro ao buscar CEP:", error);
      }
      setLoadingCep(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Dados Pessoais e Acesso
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="full_name">Nome Completo *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => handleInputChange("full_name", e.target.value)}
                placeholder="Nome completo do paciente"
                required
              />
            </div>
            <div>
              <Label htmlFor="cpf">CPF (será o login) *</Label>
              <Input
                id="cpf"
                value={formData.cpf}
                onChange={(e) => handleInputChange("cpf", e.target.value)}
                placeholder="000.000.000-00"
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
            <div>
              <Label>Gênero</Label>
              <Select value={formData.gender} onValueChange={(value) => handleInputChange("gender", value)}>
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
            <div>
              <Label>Status</Label>
              <Select value={formData.status} onValueChange={(value) => handleInputChange("status", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Contato
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <Label htmlFor="whatsapp_number">WhatsApp</Label>
              <Input
                id="whatsapp_number"
                value={formData.whatsapp_number}
                onChange={(e) => handleInputChange("whatsapp_number", e.target.value)}
                placeholder="(11) 98765-4321 (para lembretes)"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="email@exemplo.com"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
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
                placeholder="Apartamento 101"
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
            <div>
              <Label htmlFor="state">Estado</Label>
              <Input
                id="state"
                value={formData.address.state}
                onChange={(e) => handleAddressChange("state", e.target.value)}
                placeholder="SP"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contato de Emergência</CardTitle>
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
                placeholder="(11) 99999-9999"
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

      <Card>
        <CardHeader>
          <CardTitle>Observações Médicas</CardTitle>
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

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-green-600 to-green-700">
          <Save className="w-4 h-4 mr-2" />
          {patient ? "Atualizar" : "Salvar"} Paciente
        </Button>
      </div>
    </form>
  );
}
