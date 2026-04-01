import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, X } from "lucide-react";

export default function EvolucaoForm({ evolucao, patients, professionals, onSave, onCancel, isProfessionalView = false }) {
  const [formData, setFormData] = useState({
    patient_id: evolucao?.patient_id || "",
    professional_id: evolucao?.professional_id || (isProfessionalView && professionals?.length === 1 ? professionals[0].id : ""),
    evolution_date: evolucao?.evolution_date ? evolucao.evolution_date.split('T')[0] + 'T' + evolucao.evolution_date.split('T')[1].substring(0, 5) : new Date().toISOString().slice(0, 16),
    title: evolucao?.title || "",
    content: evolucao?.content || "",
    status: evolucao?.status || "finalizado"
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.content.trim()) {
      alert("Por favor, preencha o conteúdo da evolução.");
      return;
    }
    
    if (!formData.patient_id) {
      alert("Por favor, selecione um paciente.");
      return;
    }
    
    if (!formData.professional_id) {
      alert("Por favor, selecione um profissional.");
      return;
    }
    
    // Adiciona categoria_profissional do profissional selecionado
    const selectedProfessional = professionals?.find(p => p.id === formData.professional_id);
    const dataToSave = {
      ...formData,
      categoria_profissional: selectedProfessional?.specialty || selectedProfessional?.full_name || "Geral"
    };
    
    onSave(dataToSave);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Paciente *</Label>
          <Select value={formData.patient_id} onValueChange={(val) => handleChange("patient_id", val)} required>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o paciente" />
            </SelectTrigger>
            <SelectContent>
              {patients?.map(patient => (
                <SelectItem key={patient.id} value={patient.id}>
                  {patient.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!isProfessionalView && (
          <div>
            <Label>Profissional *</Label>
            <Select value={formData.professional_id} onValueChange={(val) => handleChange("professional_id", val)} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o profissional" />
              </SelectTrigger>
              <SelectContent>
                {professionals?.map(prof => (
                  <SelectItem key={prof.id} value={prof.id}>
                    {prof.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div>
          <Label>Data e Hora *</Label>
          <Input
            type="datetime-local"
            value={formData.evolution_date}
            onChange={(e) => handleChange("evolution_date", e.target.value)}
            required
          />
        </div>

        <div>
          <Label>Status</Label>
          <Select value={formData.status} onValueChange={(val) => handleChange("status", val)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rascunho">Rascunho</SelectItem>
              <SelectItem value="finalizado">Finalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label>Título (Opcional)</Label>
        <Input
          value={formData.title}
          onChange={(e) => handleChange("title", e.target.value)}
          placeholder="Ex: Evolução pós-operatória - 3º dia"
        />
      </div>

      <div>
        <Label>Conteúdo da Evolução *</Label>
        <Textarea
          value={formData.content}
          onChange={(e) => handleChange("content", e.target.value)}
          placeholder="Descreva a evolução do paciente, observações clínicas, alterações no quadro, resposta ao tratamento..."
          className="h-64 resize-none"
          required
        />
        <p className="text-xs text-slate-500 mt-1">
          {formData.content.length} caracteres
        </p>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700">
          <Save className="w-4 h-4 mr-2" />
          Salvar Evolução
        </Button>
      </div>
    </form>
  );
}