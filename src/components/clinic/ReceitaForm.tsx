import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Save, X, Pill, User, FileText } from "lucide-react";

export type MedicationRow = {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
};

export type ReceitaFormState = {
  patient_id: string;
  professional_id: string;
  prescription_date: string;
  medications: MedicationRow[];
  general_instructions: string;
  diagnosis: string;
  notes: string;
  status: string;
};

type PatientOption = { id: string; full_name?: string };
type ProfessionalOption = { id: string; full_name?: string; crm?: string };

export type ReceitaPartial = Partial<ReceitaFormState> & {
  medications?: MedicationRow[];
};

type ReceitaFormProps = {
  receita?: ReceitaPartial | null;
  patients: PatientOption[];
  professionals: ProfessionalOption[];
  onSave: (data: ReceitaFormState & { medications: MedicationRow[] }) => void;
  onCancel: () => void;
  isProfessionalView?: boolean;
};

const defaultMedication = (): MedicationRow => ({
  name: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
});

export default function ReceitaForm({
  receita,
  patients,
  professionals,
  onSave,
  onCancel,
  isProfessionalView = false,
}: ReceitaFormProps) {
  const [formData, setFormData] = useState<ReceitaFormState>({
    patient_id: receita?.patient_id || "",
    professional_id:
      receita?.professional_id ||
      (isProfessionalView && professionals?.length === 1 ? professionals[0].id : ""),
    prescription_date: receita?.prescription_date || new Date().toISOString().split("T")[0],
    medications: receita?.medications?.length
      ? receita.medications.map((m) => ({ ...defaultMedication(), ...m }))
      : [defaultMedication()],
    general_instructions: receita?.general_instructions || "",
    diagnosis: receita?.diagnosis || "",
    notes: receita?.notes || "",
    status: receita?.status || "rascunho",
  });

  const handleInputChange = <K extends keyof ReceitaFormState>(field: K, value: ReceitaFormState[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleMedicationChange = (
    index: number,
    field: keyof MedicationRow,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      medications: prev.medications.map((med, i) => (i === index ? { ...med, [field]: value } : med)),
    }));
  };

  const addMedication = () => {
    setFormData((prev) => ({
      ...prev,
      medications: [...prev.medications, defaultMedication()],
    }));
  };

  const removeMedication = (index: number) => {
    if (formData.medications.length > 1) {
      setFormData((prev) => ({
        ...prev,
        medications: prev.medications.filter((_, i) => i !== index),
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanedMedications = formData.medications.filter((med) => med.name.trim());

    if (cleanedMedications.length === 0) {
      alert("É necessário adicionar pelo menos um medicamento.");
      return;
    }

    onSave({
      ...formData,
      medications: cleanedMedications,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Dados da Receita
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
                <Label>Médico Prescritor *</Label>
                <Select
                  value={formData.professional_id}
                  onValueChange={(value) => handleInputChange("professional_id", value)}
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
              <Label>Data da Prescrição *</Label>
              <Input
                type="date"
                value={formData.prescription_date}
                onChange={(e) => handleInputChange("prescription_date", e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <Label>Diagnóstico</Label>
            <Input
              value={formData.diagnosis}
              onChange={(e) => handleInputChange("diagnosis", e.target.value)}
              placeholder="Diagnóstico relacionado à prescrição"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Pill className="w-5 h-5" />
              Medicamentos Prescritos
            </CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMedication}>
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Medicamento
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {formData.medications.map((medication, index) => (
            <div key={index} className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-slate-700">Medicamento {index + 1}</h4>
                {formData.medications.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeMedication(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label>Nome do Medicamento *</Label>
                  <Input
                    value={medication.name}
                    onChange={(e) => handleMedicationChange(index, "name", e.target.value)}
                    placeholder="Ex: Dipirona 500mg"
                    required
                  />
                </div>
                <div>
                  <Label>Dosagem</Label>
                  <Input
                    value={medication.dosage}
                    onChange={(e) => handleMedicationChange(index, "dosage", e.target.value)}
                    placeholder="Ex: 500mg, 1 comprimido"
                  />
                </div>
                <div>
                  <Label>Frequência</Label>
                  <Input
                    value={medication.frequency}
                    onChange={(e) => handleMedicationChange(index, "frequency", e.target.value)}
                    placeholder="Ex: 3x ao dia, de 8 em 8 horas"
                  />
                </div>
                <div>
                  <Label>Duração</Label>
                  <Input
                    value={medication.duration}
                    onChange={(e) => handleMedicationChange(index, "duration", e.target.value)}
                    placeholder="Ex: 7 dias, 2 semanas"
                  />
                </div>
                <div>
                  <Label>Instruções Específicas</Label>
                  <Input
                    value={medication.instructions}
                    onChange={(e) => handleMedicationChange(index, "instructions", e.target.value)}
                    placeholder="Ex: tomar com alimentos"
                  />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Orientações Gerais
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Instruções Gerais</Label>
            <Textarea
              value={formData.general_instructions}
              onChange={(e) => handleInputChange("general_instructions", e.target.value)}
              placeholder="Orientações gerais para o paciente..."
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
        <Button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700">
          <Save className="w-4 h-4 mr-2" />
          {receita ? "Atualizar" : "Salvar"} Receita
        </Button>
      </div>
    </form>
  );
}
