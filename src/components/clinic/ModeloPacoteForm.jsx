import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function ModeloPacoteForm({ modelo, services, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    service_id: "",
    sessions_count: 1,
    price: 0,
    validity_days: 30,
    status: "ativo",
  });

  useEffect(() => {
    if (modelo) {
      setFormData({
        name: modelo.name || "",
        description: modelo.description || "",
        service_id: modelo.service_id || "",
        sessions_count: modelo.sessions_count || 1,
        price: modelo.price || 0,
        validity_days: modelo.validity_days || 30,
        status: modelo.status || "ativo",
      });
    }
  }, [modelo]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Nome do Pacote</Label>
        <Input value={formData.name} onChange={e => handleInputChange('name', e.target.value)} required />
      </div>
      <div>
        <Label>Descrição</Label>
        <Textarea value={formData.description} onChange={e => handleInputChange('description', e.target.value)} />
      </div>
      <div>
        <Label>Serviço Principal</Label>
        <Select value={formData.service_id} onValueChange={val => handleInputChange('service_id', val)} required>
          <SelectTrigger><SelectValue placeholder="Selecione..."/></SelectTrigger>
          <SelectContent>
            {services.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
            <Label>Nº de Sessões</Label>
            <Input type="number" min="1" value={formData.sessions_count} onChange={e => handleInputChange('sessions_count', parseInt(e.target.value))} required />
        </div>
        <div>
            <Label>Preço do Pacote (R$)</Label>
            <Input type="number" step="0.01" value={formData.price} onChange={e => handleInputChange('price', parseFloat(e.target.value))} required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
            <Label>Validade (dias)</Label>
            <Input type="number" min="1" value={formData.validity_days} onChange={e => handleInputChange('validity_days', parseInt(e.target.value))} required />
        </div>
        <div>
            <Label>Status</Label>
            <Select value={formData.status} onValueChange={val => handleInputChange('status', val)}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
            </Select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Salvar Modelo</Button>
      </div>
    </form>
  );
}