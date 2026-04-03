import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Professional } from "@/entities/Professional";
import { base44 } from "@/api/base44Client";
import { Upload, AlertCircle, Trash2 } from "lucide-react";

export type ProfessionalProfile = {
  id?: string;
  email?: string;
  full_name?: string;
  cpf?: string;
  conselho_profissional?: string;
  crm?: string;
  specialty?: string;
  photo_url?: string | null;
  signature_url?: string | null;
  user_category?: string;
  clinic_ids?: string[];
  work_hours?: Record<string, unknown>;
  max_patients_per_day?: number;
};

export type ProfessionalProfileModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  professional: ProfessionalProfile | null | undefined;
  onUpdate?: () => void;
};

type ProfileFormState = {
  email: string;
  password: string;
  passwordConfirm: string;
  work_hours: Record<string, unknown>;
  max_patients_per_day: number;
};

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export default function ProfessionalProfileModal({
  open,
  onOpenChange,
  professional,
  onUpdate,
}: ProfessionalProfileModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [formData, setFormData] = useState<ProfileFormState>({
    email: professional?.email || "",
    password: "",
    passwordConfirm: "",
    work_hours: professional?.work_hours || {},
    max_patients_per_day: professional?.max_patients_per_day || 0,
  });

  const isClinicLinked =
    professional?.clinic_ids && professional.clinic_ids.length > 0;

  const handleInputChange = <K extends keyof ProfileFormState>(
    field: K,
    value: ProfileFormState[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
    setSuccess("");
  };

  const handlePhotoUpload = async () => {
    if (!photoFile || !professional?.id) return;
    setUploading(true);
    setError("");

    try {
      const uploadRes = await base44.integrations.Core.UploadFile({
        file: photoFile,
      });
      await Professional.update(professional.id, {
        photo_url: uploadRes.file_url,
      });
      setPhotoFile(null);
      setSuccess("Foto atualizada com sucesso!");
      setTimeout(() => {
        onUpdate?.();
        onOpenChange(false);
      }, 1500);
    } catch (err) {
      setError("Erro ao fazer upload da foto: " + errMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSignatureUpload = async () => {
    if (!signatureFile || !professional?.id) return;
    setUploading(true);
    setError("");

    try {
      const uploadRes = await base44.integrations.Core.UploadFile({
        file: signatureFile,
      });
      await Professional.update(professional.id, {
        signature_url: uploadRes.file_url,
      });
      setSignatureFile(null);
      setSuccess("Assinatura atualizada com sucesso!");
      setTimeout(() => {
        onUpdate?.();
      }, 1500);
    } catch (err) {
      setError("Erro ao fazer upload da assinatura: " + errMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveSignature = async () => {
    if (!professional?.id) return;
    if (!window.confirm("Tem certeza que deseja remover a assinatura?")) return;
    setError("");

    try {
      await Professional.update(professional.id, { signature_url: null });
      setSuccess("Assinatura removida com sucesso!");
      setTimeout(() => {
        onUpdate?.();
      }, 1500);
    } catch (err) {
      setError("Erro ao remover assinatura: " + errMessage(err));
    }
  };

  const handleSaveProfile = async () => {
    if (!professional?.id) return;
    setError("");
    setSuccess("");

    if (!formData.email) {
      setError("Email é obrigatório");
      return;
    }

    if (formData.password && formData.password.length < 6) {
      setError("Senha deve ter pelo menos 6 caracteres");
      return;
    }

    if (formData.password && formData.password !== formData.passwordConfirm) {
      setError("As senhas não coincidem");
      return;
    }

    setLoading(true);
    try {
      const updateData: Record<string, unknown> = {
        email: formData.email,
        max_patients_per_day: formData.max_patients_per_day,
      };
      if (formData.password) {
        updateData.password = formData.password;
      }
      if (isClinicLinked) {
        updateData.work_hours = formData.work_hours;
      }

      await Professional.update(professional.id, updateData);
      setSuccess("Perfil atualizado com sucesso!");
      setFormData((prev) => ({ ...prev, password: "", passwordConfirm: "" }));

      setTimeout(() => {
        onUpdate?.();
        onOpenChange(false);
      }, 1500);
    } catch (err) {
      setError("Erro ao atualizar perfil: " + errMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!professional?.id) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <p className="text-sm text-muted-foreground">Carregando perfil…</p>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Meu Perfil</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Foto de Perfil</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="w-20 h-20">
                  <AvatarImage
                    src={
                      photoFile
                        ? URL.createObjectURL(photoFile)
                        : (professional.photo_url ?? undefined)
                    }
                  />
                  <AvatarFallback className="bg-gradient-to-r from-emerald-100 to-emerald-200 text-emerald-800 text-lg font-semibold">
                    {professional.full_name?.charAt(0)?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="mb-2">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        setPhotoFile(e.target.files?.[0] || null)
                      }
                      className="cursor-pointer"
                    />
                  </div>
                  <Button
                    onClick={handlePhotoUpload}
                    disabled={!photoFile || uploading}
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? "Enviando..." : "Atualizar Foto"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Nome Completo</Label>
                <Input
                  value={professional.full_name || ""}
                  disabled
                  className="bg-slate-100"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>CPF</Label>
                  <Input
                    value={professional.cpf || ""}
                    disabled
                    className="bg-slate-100"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Este campo não pode ser alterado
                  </p>
                </div>
                <div>
                  <Label>Órgão Profissional</Label>
                  <Input
                    value={`${professional.conselho_profissional ?? ""} - ${professional.crm ?? ""}`}
                    disabled
                    className="bg-slate-100"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Este campo não pode ser alterado
                  </p>
                </div>
              </div>
              <div>
                <Label>Especialidade</Label>
                <Input
                  value={professional.specialty || ""}
                  disabled
                  className="bg-slate-100"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dados de Acesso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    handleInputChange("email", e.target.value)
                  }
                  placeholder="seu@email.com"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="password">
                  Nova Senha (deixe em branco para manter a atual)
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    handleInputChange("password", e.target.value)
                  }
                  placeholder="Mínimo 6 caracteres"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="passwordConfirm">Confirmar Nova Senha</Label>
                <Input
                  id="passwordConfirm"
                  type="password"
                  value={formData.passwordConfirm}
                  onChange={(e) =>
                    handleInputChange("passwordConfirm", e.target.value)
                  }
                  placeholder="Confirme a senha"
                  className="mt-1"
                />
              </div>
            </CardContent>
          </Card>

          {professional.user_category === "profissional_medico" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Assinatura Digital</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {professional.signature_url ? (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-1">
                        Assinatura Atual
                      </p>
                      <img
                        src={professional.signature_url}
                        alt="Assinatura"
                        className="max-h-20 max-w-40"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRemoveSignature}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Remover
                    </Button>
                  </div>
                ) : null}
                <div>
                  <Label htmlFor="signature">
                    Fazer Upload de Assinatura (PNG ou JPG)
                  </Label>
                  <Input
                    id="signature"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) =>
                      setSignatureFile(e.target.files?.[0] || null)
                    }
                    className="cursor-pointer mt-1"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Recomendado: imagem com fundo transparente
                  </p>
                </div>
                <Button
                  onClick={handleSignatureUpload}
                  disabled={!signatureFile || uploading}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {uploading ? "Enviando..." : "Atualizar Assinatura"}
                </Button>
              </CardContent>
            </Card>
          )}

          {error ? (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          ) : null}

          {success ? (
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-green-800">
                {success}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
            <Button
              onClick={handleSaveProfile}
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {loading ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
