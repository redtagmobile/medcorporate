import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, HelpCircle, List } from "lucide-react";

export type ModeloQuestion = {
  type?: string;
  question?: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
};

export type ModeloSection = {
  title?: string;
  questions?: ModeloQuestion[];
};

export type ModeloAnamneseData = {
  name?: string;
  specialty?: string;
  is_active?: boolean;
  description?: string;
  sections?: ModeloSection[];
};

export type ModeloAnamneseViewerProps = {
  modelo: ModeloAnamneseData;
  onClose?: () => void;
};

export default function ModeloAnamneseViewer({
  modelo,
}: ModeloAnamneseViewerProps) {

  const getFieldTypeIcon = (type: string | undefined) => {
    switch (type) {
      case "text":
        return "📝";
      case "textarea":
        return "📄";
      case "select":
        return "📋";
      case "radio":
        return "⚪";
      case "checkbox":
        return "☑️";
      case "number":
        return "#️⃣";
      case "date":
        return "📅";
      default:
        return "❓";
    }
  };

  const getFieldTypeName = (type: string | undefined) => {
    switch (type) {
      case "text":
        return "Texto curto";
      case "textarea":
        return "Texto longo";
      case "select":
        return "Lista suspensa";
      case "radio":
        return "Múltipla escolha (uma opção)";
      case "checkbox":
        return "Múltipla escolha (várias opções)";
      case "number":
        return "Número";
      case "date":
        return "Data";
      default:
        return "Desconhecido";
    }
  };

  const totalQuestions =
    modelo.sections?.reduce(
      (total, section) => total + (section.questions?.length || 0),
      0
    ) || 0;

  return (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                {modelo.name}
              </CardTitle>
              <div className="flex items-center gap-2 mt-2">
                <Badge className="bg-blue-100 text-blue-800">
                  {modelo.specialty}
                </Badge>
                <Badge
                  className={
                    modelo.is_active
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }
                >
                  {modelo.is_active ? "Ativo" : "Inativo"}
                </Badge>
              </div>
            </div>
            <div className="text-right text-sm text-slate-500">
              <p>{modelo.sections?.length || 0} seções</p>
              <p>{totalQuestions} perguntas</p>
            </div>
          </div>
        </CardHeader>
        {modelo.description ? (
          <CardContent>
            <p className="text-slate-600">{modelo.description}</p>
          </CardContent>
        ) : null}
      </Card>

      <div className="space-y-4">
        {modelo.sections?.map((section, sectionIndex) => (
          <Card key={sectionIndex} className="border-l-4 border-l-blue-500">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{section.title}</CardTitle>
                <Badge variant="outline">
                  {section.questions?.length || 0} perguntas
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {section.questions?.map((question, questionIndex) => (
                <div
                  key={questionIndex}
                  className="border rounded-lg p-4 bg-slate-50"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">
                      {getFieldTypeIcon(question.type)}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="font-medium text-slate-900 mb-1">
                            {question.question}
                            {question.required ? (
                              <span className="text-red-500 ml-1">*</span>
                            ) : null}
                          </h4>
                          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
                            <span>{getFieldTypeName(question.type)}</span>
                            {question.required ? (
                              <Badge className="bg-red-100 text-red-800 text-xs">
                                Obrigatório
                              </Badge>
                            ) : null}
                          </div>
                          {question.placeholder ? (
                            <p className="text-sm text-slate-400 italic">
                              Placeholder: &quot;{question.placeholder}&quot;
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {(question.type === "select" ||
                        question.type === "radio" ||
                        question.type === "checkbox") &&
                        question.options &&
                        question.options.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium text-slate-600 mb-2">
                              Opções:
                            </p>
                            <div className="space-y-1">
                              {question.options.map((option, optionIndex) => (
                                <div
                                  key={optionIndex}
                                  className="flex items-center gap-2 text-sm"
                                >
                                  <span className="text-slate-400">
                                    {question.type === "checkbox" ? "☐" : "○"}
                                  </span>
                                  <span>{option}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                      <div className="mt-3 p-3 bg-white border rounded-md">
                        <p className="text-xs text-slate-400 mb-1">Preview:</p>
                        {question.type === "text" && (
                          <input
                            type="text"
                            placeholder={
                              question.placeholder || "Digite aqui..."
                            }
                            className="w-full p-2 border rounded text-sm"
                            disabled
                          />
                        )}
                        {question.type === "textarea" && (
                          <textarea
                            placeholder={
                              question.placeholder || "Digite aqui..."
                            }
                            className="w-full p-2 border rounded text-sm h-20"
                            disabled
                          />
                        )}
                        {question.type === "number" && (
                          <input
                            type="number"
                            placeholder={question.placeholder || "0"}
                            className="w-full p-2 border rounded text-sm"
                            disabled
                          />
                        )}
                        {question.type === "date" && (
                          <input
                            type="date"
                            className="w-full p-2 border rounded text-sm"
                            disabled
                          />
                        )}
                        {question.type === "select" && (
                          <select
                            className="w-full p-2 border rounded text-sm"
                            disabled
                          >
                            <option>Selecione uma opção...</option>
                            {question.options?.map((option, i) => (
                              <option key={i}>{option}</option>
                            ))}
                          </select>
                        )}
                        {question.type === "radio" && (
                          <div className="space-y-2">
                            {question.options?.map((option, i) => (
                              <label
                                key={i}
                                className="flex items-center gap-2 text-sm"
                              >
                                <input
                                  type="radio"
                                  name={`preview_${questionIndex}`}
                                  disabled
                                />
                                {option}
                              </label>
                            ))}
                          </div>
                        )}
                        {question.type === "checkbox" && (
                          <div className="space-y-2">
                            {question.options?.map((option, i) => (
                              <label
                                key={i}
                                className="flex items-center gap-2 text-sm"
                              >
                                <input type="checkbox" disabled />
                                {option}
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )) || (
                <div className="text-center py-8 text-slate-400">
                  <HelpCircle className="w-12 h-12 mx-auto mb-2" />
                  <p>Nenhuma pergunta nesta seção</p>
                </div>
              )}
            </CardContent>
          </Card>
        )) || (
          <div className="text-center py-12 text-slate-400">
            <List className="w-16 h-16 mx-auto mb-4" />
            <p>Nenhuma seção configurada</p>
          </div>
        )}
      </div>
    </div>
  );
}
