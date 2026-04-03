import { useState, type FormEvent, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Professional } from "@/entities/Professional";
import { ClinicUser } from "@/entities/ClinicUser";
import { Patient } from "@/entities/Patient";
import { Admin } from "@/entities/Admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, ArrowLeft, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

type DocUpload = {
  tipo: string;
  nome: string;
  url: string;
  data_upload: string;
};

type FormState = {
  full_name: string;
  email: string;
  password: string;
  passwordConfirm: string;
  cpf: string;
  phone: string;
  conselho_profissional: string;
  crm: string;
  specialty: string;
  documentos: DocUpload[];
};

type EmailRow = { email?: string };

export default function CadastroProfissionalSaudePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [certificados, setCertificados] = useState<DocUpload[]>([]);

  const [formData, setFormData] = useState<FormState>({
    full_name: "",
    email: "",
    password: "",
    passwordConfirm: "",
    cpf: "",
    phone: "",
    conselho_profissional: "CRM",
    crm: "",
    specialty: "",
    documentos: [],
  });

  const handleInputChange = (field: keyof FormState, value: string | DocUpload[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setLoading(true);
    try {
      const uploadedDocs: DocUpload[] = [];
      for (const file of files) {
        if (file.type !== 'application/pdf') {
          setError("Apenas arquivos PDF são permitidos");
          setLoading(false);
          return;
        }
        const uploadRes = (await base44.integrations.Core.UploadFile({ file })) as {
          file_url: string;
        };
        uploadedDocs.push({
          tipo: "certificado",
          nome: file.name,
          url: uploadRes.file_url,
          data_upload: new Date().toISOString().split("T")[0],
        });
      }
      setFormData((prev) => ({
        ...prev,
        documentos: [...prev.documentos, ...uploadedDocs],
      }));
      setCertificados((prev) => [...prev, ...uploadedDocs]);
      setError("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError("Erro ao fazer upload do arquivo: " + msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCertificado = (index: number) => {
    setCertificados((prev) => prev.filter((_, i) => i !== index));
    setFormData((prev) => ({
      ...prev,
      documentos: prev.documentos.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    // Validações
    if (!formData.full_name || !formData.email || !formData.password) {
      setError("Nome, email e senha são obrigatórios");
      return;
    }

    if (formData.password !== formData.passwordConfirm) {
      setError("As senhas não coincidem");
      return;
    }

    if (formData.password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres");
      return;
    }

    if (!formData.cpf || formData.cpf.length < 11) {
      setError("CPF inválido");
      return;
    }

    if (!formData.phone) {
      setError("Telefone é obrigatório");
      return;
    }

    if (!formData.specialty) {
      setError("Especialidade é obrigatória");
      return;
    }

    if (!formData.crm) {
      setError(`Número profissional (${formData.conselho_profissional}) é obrigatório`);
      return;
    }

    setLoading(true);
    try {
      // Valida email único em todas as entidades
      const allProfessionals = ((await Professional.list().catch(() => [])) as EmailRow[]) || [];
      const allClinicUsers = ((await ClinicUser.list().catch(() => [])) as EmailRow[]) || [];
      const allPatients = ((await Patient.list().catch(() => [])) as EmailRow[]) || [];
      const allAdmins = ((await Admin.list().catch(() => [])) as EmailRow[]) || [];

      const email =
        formData.email.trim().toLowerCase();
      const emailInUse =
        allProfessionals.some((p) => p.email?.toLowerCase() === email) ||
        allClinicUsers.some((u) => u.email?.toLowerCase() === email) ||
        allPatients.some((p) => p.email?.toLowerCase() === email) ||
        allAdmins.some((a) => a.email?.toLowerCase() === email);

      if (emailInUse) {
        setError("Este email já está registrado no sistema. Use outro email.");
        setLoading(false);
        return;
      }

      // Valida CPF único
      const professionalsByCpf = await Professional.filter({ cpf: formData.cpf });
      if (professionalsByCpf.length > 0) {
        setError("Este CPF já foi cadastrado no sistema");
        setLoading(false);
        return;
      }

      // Valida número profissional único
      const professionalsByNumber = await Professional.filter({ crm: formData.crm });
      if (professionalsByNumber.length > 0) {
        setError(`Este número profissional (${formData.conselho_profissional}) já foi cadastrado`);
        setLoading(false);
        return;
      }
      const professionalData = {
        full_name: formData.full_name,
        email: formData.email,
        password: formData.password,
        cpf: formData.cpf,
        phone: formData.phone,
        specialty: formData.specialty,
        conselho_profissional: formData.conselho_profissional,
        crm: formData.crm || "",
        user_category: "profissional_medico",
        registration_status: "pendente",
        status: "ativo",
        clinic_ids: [],
        documentos: formData.documentos
      };

      await Professional.create(professionalData);

      // Salva na sessão para login automático
      sessionStorage.setItem('professional_user', JSON.stringify({ 
        email: formData.email, 
        full_name: formData.full_name 
      }));

      // Exibe notificação de sucesso
      toast.success("Cadastro realizado com sucesso! Redirecionando...");
      
      // Redireciona para o acesso profissional
      setTimeout(() => {
        navigate(createPageUrl("AcessoProfissional"));
      }, 1500);
    } catch (err: unknown) {
      console.error("Erro ao criar profissional:", err);
      const msg = err instanceof Error ? err.message : "Tente novamente";
      setError("Erro ao criar conta: " + msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 flex items-center justify-center">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">MED Corporate</h1>
          <p className="text-slate-600">Cadastro de Profissional de Saúde</p>
        </div>

        {/* Card */}
        <Card className="shadow-xl border-0">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-lg">
            <CardTitle>Criar Conta Profissional</CardTitle>
            <CardDescription className="text-blue-100">
              Preencha os dados abaixo para se registrar como profissional
            </CardDescription>
          </CardHeader>

          <CardContent className="p-8">
            {error && (
              <Alert className="mb-6 bg-red-50 border-red-200">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Informações Pessoais */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Informações Pessoais</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="full_name">Nome Completo *</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => handleInputChange("full_name", e.target.value)}
                      placeholder="Digite seu nome completo"
                      className="mt-1"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        placeholder="seu@email.com"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Telefone *</Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        placeholder="(85) 99999-9999"
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="password">Senha *</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => handleInputChange("password", e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="passwordConfirm">Confirmar Senha *</Label>
                      <Input
                        id="passwordConfirm"
                        type="password"
                        value={formData.passwordConfirm}
                        onChange={(e) => handleInputChange("passwordConfirm", e.target.value)}
                        placeholder="Confirme sua senha"
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Dados Profissionais */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Dados Profissionais</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cpf">CPF *</Label>
                      <Input
                        id="cpf"
                        value={formData.cpf}
                        onChange={(e) => handleInputChange("cpf", e.target.value.replace(/\D/g, ''))}
                        placeholder="00000000000"
                        maxLength={11}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="specialty">Especialidade *</Label>
                      <Select value={formData.specialty} onValueChange={(val) => handleInputChange("specialty", val)}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Selecione uma especialidade" />
                        </SelectTrigger>
                        <SelectContent className="max-h-48 overflow-y-auto">
                          <SelectItem value="clinica_medica">Clínica Médica</SelectItem>
                          <SelectItem value="cardiologia">Cardiologia</SelectItem>
                          <SelectItem value="dermatologia">Dermatologia</SelectItem>
                          <SelectItem value="endocrinologia">Endocrinologia</SelectItem>
                          <SelectItem value="fisioterapia">Fisioterapia</SelectItem>
                          <SelectItem value="ginecologia">Ginecologia</SelectItem>
                          <SelectItem value="neurologia">Neurologia</SelectItem>
                          <SelectItem value="odontologia">Odontologia</SelectItem>
                          <SelectItem value="oftalmologia">Oftalmologia</SelectItem>
                          <SelectItem value="ortopedia">Ortopedia</SelectItem>
                          <SelectItem value="otorrinolaringologia">Otorrinolaringologia</SelectItem>
                          <SelectItem value="pediatria">Pediatria</SelectItem>
                          <SelectItem value="psicologia">Psicologia</SelectItem>
                          <SelectItem value="psiquiatria">Psiquiatria</SelectItem>
                          <SelectItem value="radioterapia">Radioterapia</SelectItem>
                          <SelectItem value="ultrassonografia">Ultrassonografia</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="conselho">Órgão Profissional *</Label>
                      <Select value={formData.conselho_profissional} onValueChange={(val) => handleInputChange("conselho_profissional", val)}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CRM">CRM (Médico)</SelectItem>
                          <SelectItem value="CRO">CRO (Dentista)</SelectItem>
                          <SelectItem value="CRP">CRP (Psicólogo)</SelectItem>
                          <SelectItem value="CREFITO">CREFITO (Fisioterapeuta)</SelectItem>
                          <SelectItem value="COREN">COREN (Enfermeiro)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="crm">Número Profissional *</Label>
                      <Input
                        id="crm"
                        value={formData.crm}
                        onChange={(e) => handleInputChange("crm", e.target.value)}
                        placeholder={`Número do ${formData.conselho_profissional}`}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificados */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Certificados e Documentos</h3>
                <div className="space-y-4">
                  <p className="text-sm text-slate-600">
                    Envie certificados, diplomas e documentos profissionais em PDF
                  </p>
                  
                  <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 text-center bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept=".pdf"
                      onChange={handleFileUpload}
                      disabled={loading}
                      className="hidden"
                      id="fileInput"
                    />
                    <label htmlFor="fileInput" className="cursor-pointer block">
                      <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-sm font-medium text-blue-900">Clique para selecionar arquivos PDF</p>
                      <p className="text-xs text-blue-700 mt-1">ou arraste e solte</p>
                    </label>
                  </div>

                  {certificados.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-slate-900">Arquivos enviados:</p>
                      {certificados.map((doc, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-900">{doc.nome}</p>
                            <p className="text-xs text-slate-500">{doc.data_upload}</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveCertificado(index)}
                            className="text-red-600 hover:bg-red-50"
                          >
                            Remover
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(createPageUrl("AcessoProfissional"))}
                  className="flex-1"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                >
                  {loading ? "Criando conta..." : "Criar Conta"}
                </Button>
              </div>
            </form>

            {/* Info */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-800">
                <strong>Nota:</strong> Após o cadastro, você terá acesso como profissional. Contudo, só poderá visualizar agendamentos e atendimentos quando uma clínica o vincular. Sua conta de profissional não pode ser usada para acessar o painel de recepção, que é totalmente diferente.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-slate-600 text-sm">
            Já tem uma conta?{" "}
            <button
              onClick={() => navigate(createPageUrl("AcessoProfissional"))}
              className="text-blue-600 hover:text-blue-700 font-semibold"
            >
              Faça login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}