import { useState, type FormEvent, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Save, X, User, FileText, ClipboardCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";

export type AtestadoFormState = {
  patient_id: string;
  professional_id: string;
  issue_date: string;
  attest_type: string;
  title: string;
  pdf_url: string;
  reason: string;
  cid_code: string;
  rest_days: string;
  start_date: string;
  end_date: string;
  companion_name: string;
  companion_relationship: string;
  additional_observations: string;
  notes: string;
  status: string;
};

export type AtestadoSavePayload = AtestadoFormState & {
  clinic_id: string;
  categoria_profissional: string;
};

type PersonOption = {
  id: string;
  full_name?: string;
  specialty?: string;
  crm?: string;
};

export type AtestadoFormProps = {
  atestado?: Partial<AtestadoFormState> | null;
  patients: PersonOption[];
  professionals: PersonOption[];
  onSave: (data: AtestadoSavePayload) => void;
  onCancel: () => void;
  isProfessionalView?: boolean;
  clinicId: string;
};

export default function AtestadoForm({
  atestado,
  patients,
  professionals,
  onSave,
  onCancel,
  isProfessionalView = false,
  clinicId,
}: AtestadoFormProps) {
  const [formData, setFormData] = useState<AtestadoFormState>({
    patient_id: atestado?.patient_id || "",
    professional_id:
      atestado?.professional_id ||
      (isProfessionalView && professionals?.length === 1
        ? professionals[0].id
        : ""),
    issue_date:
      atestado?.issue_date || new Date().toISOString().split("T")[0],
    attest_type: atestado?.attest_type || "comparecimento",
    title: atestado?.title || "",
    pdf_url: atestado?.pdf_url || "",
    reason: atestado?.reason || "",
    cid_code: atestado?.cid_code || "",
    rest_days: atestado?.rest_days != null ? String(atestado.rest_days) : "",
    start_date: atestado?.start_date || "",
    end_date: atestado?.end_date || "",
    companion_name: atestado?.companion_name || "",
    companion_relationship: atestado?.companion_relationship || "",
    additional_observations: atestado?.additional_observations || "",
    notes: atestado?.notes || "",
    status: atestado?.status || "rascunho",
  });

  const [uploading, setUploading] = useState(false);

  const handleInputChange = <K extends keyof AtestadoFormState>(
    field: K,
    value: AtestadoFormState[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Por favor, selecione um arquivo PDF.");
      return;
    }

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData((prev) => ({ ...prev, pdf_url: file_url }));
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      alert("Erro ao fazer upload do arquivo.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (
      !formData.patient_id ||
      !formData.professional_id ||
      !formData.issue_date ||
      !formData.attest_type
    ) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    if (!clinicId) {
      alert("Erro: clínica não identificada. Tente fazer login novamente.");
      return;
    }

    if (
      formData.attest_type === "pdf_upload" &&
      (!formData.title || !formData.pdf_url)
    ) {
      alert("Por favor, preencha o título e faça o upload do PDF.");
      return;
    }

    const selectedProfessional = professionals?.find(
      (p) => p.id === formData.professional_id
    );
    const dataToSave: AtestadoSavePayload = {
      ...formData,
      clinic_id: clinicId,
      categoria_profissional:
        selectedProfessional?.specialty ||
        selectedProfessional?.full_name ||
        "Geral",
    };

    onSave(dataToSave);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Dados do Atestado
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Paciente *</Label>
              <Select
                value={formData.patient_id}
                onValueChange={(value) => handleInputChange("patient_id", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!isProfessionalView && (
              <div>
                <Label>Médico *</Label>
                <Select
                  value={formData.professional_id}
                  onValueChange={(value) =>
                    handleInputChange("professional_id", value)
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o médico" />
                  </SelectTrigger>
                  <SelectContent>
                    {professionals.map((prof) => (
                      <SelectItem key={prof.id} value={prof.id}>
                        {prof.full_name} - CRM {prof.crm}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Data de Emissão *</Label>
              <Input
                type="date"
                value={formData.issue_date}
                onChange={(e) =>
                  handleInputChange("issue_date", e.target.value)
                }
                required
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5" />
            Tipo e Detalhes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Tipo de Atestado *</Label>
            <Select
              value={formData.attest_type}
              onValueChange={(value) => handleInputChange("attest_type", value)}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="comparecimento">
                  Atestado de Comparecimento
                </SelectItem>
                <SelectItem value="afastamento">
                  Atestado de Afastamento
                </SelectItem>
                <SelectItem value="acompanhamento">
                  Atestado de Acompanhamento
                </SelectItem>
                <SelectItem value="pdf_upload">
                  Upload de PDF (Atestado Pronto)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.attest_type === "pdf_upload" && (
            <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div>
                <Label>Título do Atestado *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="Ex: Atestado Médico - Consulta"
                  required
                />
              </div>
              <div>
                <Label>Upload do PDF *</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => void handleFileUpload(e)}
                    disabled={uploading}
                    className="cursor-pointer"
                  />
                  {uploading ? (
                    <span className="text-sm text-gray-500">Enviando...</span>
                  ) : null}
                </div>
                {formData.pdf_url ? (
                  <p className="text-sm text-green-600 mt-2">
                    ✓ PDF carregado com sucesso
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {formData.attest_type !== "pdf_upload" && (
            <div>
              <Label>Motivo/Justificativa</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => handleInputChange("reason", e.target.value)}
                placeholder="Descreva o motivo do atestado..."
                className="h-20"
              />
            </div>
          )}

          {formData.attest_type !== "pdf_upload" && (
            <div>
              <Label>Código CID (opcional)</Label>
              <Input
                value={formData.cid_code}
                onChange={(e) => handleInputChange("cid_code", e.target.value)}
                placeholder="Ex: Z51.1"
              />
            </div>
          )}

          {formData.attest_type === "afastamento" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
              <div>
                <Label>Dias de Afastamento</Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.rest_days}
                  onChange={(e) =>
                    handleInputChange("rest_days", e.target.value)
                  }
                  placeholder="Ex: 3"
                />
              </div>
              <div>
                <Label>Data de Início</Label>
                <Input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) =>
                    handleInputChange("start_date", e.target.value)
                  }
                />
              </div>
              <div>
                <Label>Data de Fim</Label>
                <Input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) =>
                    handleInputChange("end_date", e.target.value)
                  }
                />
              </div>
            </div>
          )}

          {formData.attest_type === "acompanhamento" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div>
                <Label>Nome do Acompanhante</Label>
                <Input
                  value={formData.companion_name}
                  onChange={(e) =>
                    handleInputChange("companion_name", e.target.value)
                  }
                  placeholder="Nome completo"
                />
              </div>
              <div>
                <Label>Parentesco/Relação</Label>
                <Select
                  value={formData.companion_relationship}
                  onValueChange={(value) =>
                    handleInputChange("companion_relationship", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pai">Pai</SelectItem>
                    <SelectItem value="mae">Mãe</SelectItem>
                    <SelectItem value="esposo">Esposo(a)</SelectItem>
                    <SelectItem value="filho">Filho(a)</SelectItem>
                    <SelectItem value="irmao">Irmão/Irmã</SelectItem>
                    <SelectItem value="responsavel">
                      Responsável Legal
                    </SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Observações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Observações Adicionais</Label>
            <Textarea
              value={formData.additional_observations}
              onChange={(e) =>
                handleInputChange("additional_observations", e.target.value)
              }
              placeholder="Informações adicionais que devem constar no atestado..."
              className="h-24"
            />
          </div>
          <div>
            <Label>Observações Internas</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              placeholder="Observações para uso interno da clínica..."
              className="h-20"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button
          type="submit"
          className="bg-gradient-to-r from-green-600 to-green-700"
        >
          <Save className="w-4 h-4 mr-2" />
          {atestado ? "Atualizar" : "Salvar"} Atestado
        </Button>
      </div>
    </form>
  );
}
