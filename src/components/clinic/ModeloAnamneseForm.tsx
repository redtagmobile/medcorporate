import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  Save, 
  X, 
  Plus, 
  Trash2, 
  FileText, 
  HelpCircle,
  ChevronDown,
  ChevronUp
} from "lucide-react";

export type QuestionType =
  | "text"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "number"
  | "date";

export type AnamneseQuestion = {
  id: string;
  question: string;
  type: QuestionType;
  required: boolean;
  placeholder: string;
  options: string[];
};

export type AnamneseSection = {
  title: string;
  questions: AnamneseQuestion[];
};

export type ModeloAnamneseFormState = {
  name: string;
  specialty: string;
  description: string;
  is_active: boolean;
  sections: AnamneseSection[];
};

type ModeloPartial = Partial<ModeloAnamneseFormState> & {
  sections?: AnamneseSection[];
};

type ModeloAnamneseFormProps = {
  modelo?: ModeloPartial | null;
  onSave: (data: ModeloAnamneseFormState) => void;
  onCancel: () => void;
};

const defaultSections = (): AnamneseSection[] => [
  {
    title: "Dados Gerais",
    questions: [
      {
        id: "queixa_principal",
        question: "Qual é a sua queixa principal?",
        type: "textarea",
        required: true,
        placeholder: "Descreva o motivo da consulta...",
        options: [],
      },
    ],
  },
];

export default function ModeloAnamneseForm({ modelo, onSave, onCancel }: ModeloAnamneseFormProps) {
  const [formData, setFormData] = useState<ModeloAnamneseFormState>({
    name: modelo?.name || "",
    specialty: modelo?.specialty || "",
    description: modelo?.description || "",
    is_active: modelo?.is_active ?? true,
    sections: modelo?.sections?.length ? modelo.sections : defaultSections(),
  });

  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));

  const questionTypes = [
    { value: "text", label: "Texto curto" },
    { value: "textarea", label: "Texto longo" },
    { value: "select", label: "Lista suspensa" },
    { value: "radio", label: "Múltipla escolha (uma opção)" },
    { value: "checkbox", label: "Múltipla escolha (várias opções)" },
    { value: "number", label: "Número" },
    { value: "date", label: "Data" }
  ];

  const generateQuestionId = (question: string) => {
    return question
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, "_")
      .substring(0, 50);
  };

  const handleInputChange = <K extends keyof ModeloAnamneseFormState>(field: K, value: ModeloAnamneseFormState[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleSection = (sectionIndex: number) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionIndex)) {
        newSet.delete(sectionIndex);
      } else {
        newSet.add(sectionIndex);
      }
      return newSet;
    });
  };

  const addSection = () => {
    const newSection: AnamneseSection = {
      title: "Nova Seção",
      questions: [],
    };
    
    setFormData(prev => ({
      ...prev,
      sections: [...prev.sections, newSection]
    }));
    
    setExpandedSections((prev) => new Set<number>([...Array.from(prev), formData.sections.length]));
  };

  const removeSection = (sectionIndex: number) => {
    if (formData.sections.length <= 1) {
      alert("É necessário ter pelo menos uma seção.");
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      sections: prev.sections.filter((_, index) => index !== sectionIndex)
    }));
    
    setExpandedSections((prev) => {
      const newSet = new Set<number>();
      prev.forEach((index) => {
        if (index < sectionIndex) newSet.add(index);
        else if (index > sectionIndex) newSet.add(index - 1);
      });
      return newSet;
    });
  };

  const updateSection = (sectionIndex: number, field: keyof AnamneseSection, value: string) => {
    setFormData(prev => ({
      ...prev,
      sections: prev.sections.map((section, index) =>
        index === sectionIndex ? { ...section, [field]: value } : section
      )
    }));
  };

  const addQuestion = (sectionIndex: number) => {
    const newQuestion: AnamneseQuestion = {
      id: `pergunta_${Date.now()}`,
      question: "",
      type: "text",
      required: false,
      placeholder: "",
      options: [],
    };
    
    setFormData(prev => ({
      ...prev,
      sections: prev.sections.map((section, index) =>
        index === sectionIndex 
          ? { ...section, questions: [...section.questions, newQuestion] }
          : section
      )
    }));
  };

  const removeQuestion = (sectionIndex: number, questionIndex: number) => {
    setFormData(prev => ({
      ...prev,
      sections: prev.sections.map((section, index) =>
        index === sectionIndex
          ? { ...section, questions: section.questions.filter((_, qIndex) => qIndex !== questionIndex) }
          : section
      )
    }));
  };

  const updateQuestion = <K extends keyof AnamneseQuestion>(
    sectionIndex: number,
    questionIndex: number,
    field: K,
    value: AnamneseQuestion[K]
  ) => {
    setFormData((prev) => ({
      ...prev,
      sections: prev.sections.map((section, sIndex) =>
        sIndex === sectionIndex
          ? {
              ...section,
              questions: section.questions.map((question, qIndex) =>
                qIndex === questionIndex
                  ? {
                      ...question,
                      [field]: value,
                      id:
                        field === "question"
                          ? generateQuestionId(String(value))
                          : question.id,
                    }
                  : question
              ),
            }
          : section
      ),
    }));
  };

  const addOption = (sectionIndex: number, questionIndex: number) => {
    updateQuestion(sectionIndex, questionIndex, 'options', [
      ...(formData.sections[sectionIndex].questions[questionIndex].options || []),
      ""
    ]);
  };

  const removeOption = (sectionIndex: number, questionIndex: number, optionIndex: number) => {
    const currentOptions = formData.sections[sectionIndex].questions[questionIndex].options || [];
    updateQuestion(sectionIndex, questionIndex, 'options', 
      currentOptions.filter((_, index) => index !== optionIndex)
    );
  };

  const updateOption = (sectionIndex: number, questionIndex: number, optionIndex: number, value: string) => {
    const currentOptions = [...(formData.sections[sectionIndex].questions[questionIndex].options || [])];
    currentOptions[optionIndex] = value;
    updateQuestion(sectionIndex, questionIndex, 'options', currentOptions);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.specialty.trim()) {
      alert("Por favor, preencha o nome e a especialidade.");
      return;
    }
    
    if (formData.sections.length === 0) {
      alert("É necessário ter pelo menos uma seção.");
      return;
    }
    
    const hasEmptySections = formData.sections.some(section => !section.title.trim());
    if (hasEmptySections) {
      alert("Todas as seções devem ter um título.");
      return;
    }
    
    const hasEmptyQuestions = formData.sections.some(section =>
      section.questions.some(question => !question.question.trim())
    );
    if (hasEmptyQuestions) {
      alert("Todas as perguntas devem ter um texto.");
      return;
    }
    
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dados Básicos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Informações do Modelo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Nome do Modelo *</Label>
              <Input
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Ex: Anamnese Psicológica"
                required
              />
            </div>
            <div>
              <Label>Especialidade *</Label>
              <Input
                value={formData.specialty}
                onChange={(e) => handleInputChange("specialty", e.target.value)}
                placeholder="Ex: Psicologia"
                required
              />
            </div>
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Descreva quando usar este modelo..."
              className="h-20"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) => handleInputChange("is_active", checked === true)}
            />
            <Label htmlFor="is_active">Modelo ativo</Label>
          </div>
        </CardContent>
      </Card>

      {/* Seções */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Seções da Anamnese</h3>
          <Button type="button" variant="outline" onClick={addSection}>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Seção
          </Button>
        </div>

        {formData.sections.map((section, sectionIndex) => (
          <Card key={sectionIndex} className="border-l-4 border-l-blue-500">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleSection(sectionIndex)}
                  >
                    {expandedSections.has(sectionIndex) ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>
                  <Input
                    value={section.title}
                    onChange={(e) => updateSection(sectionIndex, 'title', e.target.value)}
                    className="font-semibold bg-transparent border-none text-lg p-0 h-auto focus-visible:ring-0"
                    placeholder="Título da seção"
                  />
                  <Badge variant="outline">
                    {section.questions?.length || 0} perguntas
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addQuestion(sectionIndex)}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                  {formData.sections.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeSection(sectionIndex)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            {expandedSections.has(sectionIndex) && (
              <CardContent className="space-y-4">
                {section.questions?.map((question, questionIndex) => (
                  <div key={questionIndex} className="border rounded-lg p-4 space-y-3 bg-slate-50">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div>
                          <Label>Pergunta *</Label>
                          <Textarea
                            value={question.question}
                            onChange={(e) => updateQuestion(sectionIndex, questionIndex, 'question', e.target.value)}
                            placeholder="Digite a pergunta..."
                            className="h-20"
                          />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <Label>Tipo de Campo</Label>
                            <Select
                              value={question.type}
                              onValueChange={(value) =>
                                updateQuestion(sectionIndex, questionIndex, "type", value as QuestionType)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {questionTypes.map(type => (
                                  <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div>
                            <Label>Placeholder</Label>
                            <Input
                              value={question.placeholder || ""}
                              onChange={(e) => updateQuestion(sectionIndex, questionIndex, 'placeholder', e.target.value)}
                              placeholder="Texto de ajuda..."
                            />
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`required_${sectionIndex}_${questionIndex}`}
                            checked={question.required || false}
                            onCheckedChange={(checked) =>
                              updateQuestion(sectionIndex, questionIndex, "required", checked === true)
                            }
                          />
                          <Label htmlFor={`required_${sectionIndex}_${questionIndex}`}>Campo obrigatório</Label>
                        </div>

                        {/* Opções para select, radio e checkbox */}
                        {(question.type === 'select' || question.type === 'radio' || question.type === 'checkbox') && (
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <Label>Opções</Label>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addOption(sectionIndex, questionIndex)}
                              >
                                <Plus className="w-3 h-3 mr-1" />
                                Opção
                              </Button>
                            </div>
                            <div className="space-y-2">
                              {(question.options || []).map((option, optionIndex) => (
                                <div key={optionIndex} className="flex gap-2">
                                  <Input
                                    value={option}
                                    onChange={(e) => updateOption(sectionIndex, questionIndex, optionIndex, e.target.value)}
                                    placeholder={`Opção ${optionIndex + 1}`}
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => removeOption(sectionIndex, questionIndex, optionIndex)}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              ))}
                              {(!question.options || question.options.length === 0) && (
                                <p className="text-sm text-slate-500">Clique em "Opção" para adicionar opções</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeQuestion(sectionIndex, questionIndex)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                
                {(!section.questions || section.questions.length === 0) && (
                  <div className="text-center py-8 text-slate-500">
                    <HelpCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                    <p>Nenhuma pergunta nesta seção</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addQuestion(sectionIndex)}
                      className="mt-2"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Primeira Pergunta
                    </Button>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Botões */}
      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700">
          <Save className="w-4 h-4 mr-2" />
          {modelo ? "Atualizar" : "Salvar"} Modelo
        </Button>
      </div>
    </form>
  );
}