import { useState, useEffect, type FormEvent } from "react";
import { ClinicUser } from "@/entities/ClinicUser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Edit, Trash2, Mail, Calendar, Stethoscope, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type FormState = {
  full_name: string;
  email: string;
  password: string;
  role: string;
  user_category: string;
  status: string;
};

const emptyForm: FormState = {
  full_name: "",
  email: "",
  password: "",
  role: "user",
  user_category: "profissional_medico",
  status: "active",
};

type ClinicSession = { clinic_id?: string; id?: string };

type InternalUserRow = {
  id: string;
  full_name: string;
  email: string;
  role?: string;
  user_category?: string;
  status: string;
  last_login?: string;
};

export default function ClinicUsuarios() {
  const [users, setUsers] = useState<InternalUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<InternalUserRow | null>(null);
  const [formData, setFormData] = useState<FormState>(emptyForm);
  const [clinicUser, setClinicUser] = useState<ClinicSession | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      let sessionUser: ClinicSession | null = null;
      try {
        const raw = sessionStorage.getItem("clinic_user");
        if (raw) sessionUser = JSON.parse(raw) as ClinicSession;
      } catch {
        sessionUser = null;
      }
      setClinicUser(sessionUser);
      if (sessionUser?.clinic_id) {
        const data = await ClinicUser.filter({ clinic_id: sessionUser.clinic_id }, "-created_date");
        setUsers(data as InternalUserRow[]);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar usuários:", error);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email || (!editingUser && !formData.password)) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }
    const cid = clinicUser?.clinic_id;
    if (!cid) {
      alert("Sessão inválida");
      return;
    }

    const payload: Record<string, unknown> = {
      ...formData,
      clinic_id: cid,
    };
    if (editingUser && !payload.password) delete payload.password;

    if (editingUser) {
      await ClinicUser.update(editingUser.id, payload);
    } else {
      await ClinicUser.create(payload);
    }
    setShowForm(false);
    setEditingUser(null);
    setFormData(emptyForm);
    loadData();
  };

  const handleEdit = (user: InternalUserRow) => {
    setEditingUser(user);
    setFormData({
      full_name: user.full_name,
      email: user.email,
      password: "",
      role: user.role || "user",
      user_category: user.user_category || "profissional_medico",
      status: user.status
    });
    setShowForm(true);
  };

  const handleDelete = async (user: InternalUserRow) => {
    let sessionUser: ClinicSession | null = null;
    try {
      const raw = sessionStorage.getItem("clinic_user");
      if (raw) sessionUser = JSON.parse(raw) as ClinicSession;
    } catch {
      sessionUser = null;
    }
    if (user.id === sessionUser?.id) {
      alert("Você não pode excluir seu próprio usuário.");
      return;
    }
    if (window.confirm(`Deseja excluir o usuário "${user.full_name}"?`)) {
      await ClinicUser.delete(user.id);
      loadData();
    }
  };

  const getCategoryLabel = (category: string | undefined) => {
    if (category === "recepcao") return "Recepção";
    return "Profissional Médico";
  };

  const getCategoryIcon = (category: string | undefined) => {
    if (category === "recepcao") return <Phone className="w-5 h-5 text-white" />;
    return <Stethoscope className="w-5 h-5 text-white" />;
  };

  const getCategoryColor = (category: string | undefined) => {
    if (category === "recepcao") return "from-orange-500 to-orange-600";
    return "from-blue-500 to-blue-600";
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#007066]"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Usuários Internos</h1>
            <p className="text-slate-600">Gerencie os usuários com acesso ao painel da clínica</p>
          </div>
          <Button
            onClick={() => { setEditingUser(null); setFormData(emptyForm); setShowForm(true); }}
            className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Novo Usuário
          </Button>
        </div>

        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <p className="text-blue-800 text-sm">
              <strong>Profissionais Médicos</strong> têm acesso completo ao painel da clínica.<br />
              <strong>Recepção</strong> tem acesso apenas a Agendamentos, tabela de Preços e recebimento de Pagamentos.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {users.map(user => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="h-full shadow-lg hover:shadow-xl transition-all duration-300 border-0 bg-white">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 bg-gradient-to-r ${getCategoryColor(user.user_category)} rounded-xl flex items-center justify-center`}>
                          {getCategoryIcon(user.user_category)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{user.full_name}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {user.email}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex gap-2 flex-wrap">
                      <Badge className={user.user_category === "recepcao"
                        ? "bg-orange-100 text-orange-800 border-orange-200"
                        : "bg-blue-100 text-blue-800 border-blue-200"
                      }>
                        {getCategoryLabel(user.user_category)}
                      </Badge>
                      <Badge className={user.role === "admin"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-gray-100 text-gray-800"
                      }>
                        {user.role === "admin" ? "Admin" : user.role === "recepcao" ? "Recepção" : "Usuário"}
                      </Badge>
                      <Badge className={user.status === "active"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                      }>
                        {user.status === "active" ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>

                    {user.last_login && (
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Último login: {new Date(user.last_login).toLocaleString('pt-BR')}
                      </p>
                    )}

                    <div className="flex justify-end gap-1 pt-2 border-t">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(user)} className="hover:bg-blue-50">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(user)} className="hover:bg-red-50 text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {users.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">Nenhum usuário cadastrado</h3>
            <p className="text-slate-500">Cadastre o primeiro usuário interno da clínica</p>
          </div>
        )}

        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingUser ? "Editar Usuário" : "Novo Usuário Interno"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Nome Completo *</Label>
                <Input
                  value={formData.full_name}
                  onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Senha {editingUser ? "(deixe em branco para manter)" : "*"}</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  required={!editingUser}
                />
              </div>

              {/* Categoria: Profissional Médico ou Recepção */}
              <div>
                <Label>Tipo de Usuário *</Label>
                <Select
                  value={formData.user_category}
                  onValueChange={val => setFormData({ ...formData, user_category: val, role: val === "recepcao" ? "recepcao" : "user" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="profissional_medico">
                      <div className="flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-blue-600" />
                        Profissional Médico
                      </div>
                    </SelectItem>
                    <SelectItem value="recepcao">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-orange-600" />
                        Recepção
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-1">
                  {formData.user_category === "recepcao"
                    ? "Recepção: acesso apenas a agendamentos, preços e pagamentos."
                    : "Profissional Médico: acesso completo ao painel."}
                </p>
              </div>

              {formData.user_category !== "recepcao" && (
                <div>
                  <Label>Permissão</Label>
                  <Select
                    value={formData.role}
                    onValueChange={val => setFormData({ ...formData, role: val })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin (acesso total)</SelectItem>
                      <SelectItem value="user">Usuário</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label>Status</Label>
                <Select value={formData.status} onValueChange={val => setFormData({ ...formData, status: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="inactive">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 justify-end pt-4">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
                <Button type="submit" className="bg-[#007066] hover:bg-[#005a52]">
                  {editingUser ? "Salvar" : "Cadastrar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}