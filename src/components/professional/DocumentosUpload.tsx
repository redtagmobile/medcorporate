import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, Trash2, Plus, ExternalLink } from "lucide-react";

const TIPOS_DOC = [
  { value: "titulo_profissional", label: "Título Profissional" },
  { value: "diploma", label: "Diploma" },
  { value: "certificado", label: "Certificado" },
  { value: "outro", label: "Outro" },
] as const;

export type ProfissionalDocumento = {
  tipo: string;
  nome: string;
  url: string;
  data_upload?: string;
};

export type DocumentosUploadProps = {
  documentos?: ProfissionalDocumento[];
  onChange: (docs: ProfissionalDocumento[]) => void;
  readOnly?: boolean;
};

export default function DocumentosUpload({
  documentos = [],
  onChange,
  readOnly = false,
}: DocumentosUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [novoDoc, setNovoDoc] = useState<{
    tipo: string;
    nome: string;
    file: File | null;
  }>({ tipo: "", nome: "", file: null });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setNovoDoc((prev) => ({ ...prev, file }));
  };

  const handleUpload = async () => {
    if (!novoDoc.tipo || !novoDoc.nome || !novoDoc.file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({
      file: novoDoc.file,
    });
    const docAdicionado: ProfissionalDocumento = {
      tipo: novoDoc.tipo,
      nome: novoDoc.nome,
      url: file_url,
      data_upload: new Date().toISOString().split("T")[0],
    };
    onChange([...documentos, docAdicionado]);
    setNovoDoc({ tipo: "", nome: "", file: null });
    setUploading(false);
    const fileInput = document.getElementById(
      "doc-file-input"
    ) as HTMLInputElement | null;
    if (fileInput) fileInput.value = "";
  };

  const handleRemove = (index: number) => {
    onChange(documentos.filter((_, i) => i !== index));
  };

  const tipoLabel = (tipo: string) =>
    TIPOS_DOC.find((t) => t.value === tipo)?.label || tipo;

  return (
    <div className="space-y-4">
      {documentos.length > 0 && (
        <div className="space-y-2">
          {documentos.map((doc, i) => (
            <div
              key={i}
              className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-3"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-[#007066] shrink-0" />
                <div>
                  <p className="font-medium text-slate-800 text-sm">
                    {doc.nome}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-xs">
                      {tipoLabel(doc.tipo)}
                    </Badge>
                    {doc.data_upload ? (
                      <span className="text-xs text-slate-400">
                        {doc.data_upload}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <a href={doc.url} target="_blank" rel="noopener noreferrer">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#007066]"
                    title="Visualizar"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </a>
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => handleRemove(i)}
                    title="Remover"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!readOnly && (
        <div className="border border-dashed border-slate-300 rounded-lg p-4 space-y-3 bg-slate-50/50">
          <p className="text-sm font-medium text-slate-600 flex items-center gap-2">
            <Plus className="w-4 h-4" /> Adicionar Documento
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Tipo *</Label>
              <Select
                value={novoDoc.tipo}
                onValueChange={(v) =>
                  setNovoDoc((prev) => ({ ...prev, tipo: v }))
                }
              >
                <SelectTrigger className="mt-1 h-9 text-sm">
                  <SelectValue placeholder="Selecione o tipo..." />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_DOC.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Nome / Descrição *</Label>
              <Input
                value={novoDoc.nome}
                onChange={(e) =>
                  setNovoDoc((prev) => ({ ...prev, nome: e.target.value }))
                }
                placeholder="Ex: CRM-SP, Diploma USP..."
                className="mt-1 h-9 text-sm"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Arquivo PDF *</Label>
            <input
              id="doc-file-input"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              className="mt-1 block w-full text-sm text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-[#007066] file:text-white hover:file:bg-[#005a52] cursor-pointer"
            />
          </div>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={
              uploading || !novoDoc.tipo || !novoDoc.nome || !novoDoc.file
            }
            className="bg-[#007066] hover:bg-[#005a52] text-white h-9 text-sm"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />{" "}
                Enviando...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" /> Enviar Documento
              </>
            )}
          </Button>
        </div>
      )}

      {documentos.length === 0 && readOnly && (
        <p className="text-sm text-slate-400 italic">
          Nenhum documento enviado.
        </p>
      )}
    </div>
  );
}
