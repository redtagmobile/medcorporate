import { useState, useEffect } from "react";
import { Admin } from "@/entities/Admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Edit, Trash2, Mail, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type AdminRow = {
  id: string;
  full_name?: string;
  email?: string;
  status?: string;
  last_login?: string;
};

export default function AdminUsuarios() {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminRow | null>(null);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    status: "active"
  });
  const [currentUser, setCurrentUser] = useState<{ role: string } | null>(null);

  useEffect(() => {
    const superAdminAuth = sessionStorage.getItem('super_admin_authenticated');
    const adminUser = sessionStorage.getItem('admin_user');
    
    if (superAdminAuth === 'true') {
      setCurrentUser({ role: 'super_admin' });
    } else if (adminUser) {
      setCurrentUser({ role: 'admin_viewer' });
    }
    
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      const data = (await Admin.list("-created_date")) as AdminRow[];
      setAdmins(data);
    } catch (error: unknown) {
      console.error("Erro ao carregar administradores:", error);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.full_name || !formData.email || (!editingAdmin && !formData.password)) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      if (editingAdmin) {
        const updateData: Record<string, unknown> = { ...formData };
        if (!updateData.password) {
          delete updateData.password;
        }
        await Admin.update(editingAdmin.id, updateData);
      } else {
        await Admin.create(formData);
      }
      
      setShowForm(false);
      setEditingAdmin(null);
      setFormData({ full_name: "", email: "", password: "", status: "active" });
      loadAdmins();
    } catch (error: unknown) {
      console.error("Erro ao salvar administrador:", error);
      alert("Erro ao salvar administrador");
    }
  };

  const handleEdit = (admin: AdminRow) => {
    // Apenas Super Admin pode editar
    if (currentUser?.role !== 'super_admin') {
      alert("Apenas o Super Admin pode editar administradores");
      return;
    }
    
    setEditingAdmin(admin);
    setFormData({
      full_name: admin.full_name ?? "",
      email: admin.email ?? "",
      password: "",
      status: admin.status ?? "active",
    });
    setShowForm(true);
  };

  const handleDelete = async (admin: AdminRow) => {
    // Super Admin não pode ser apagado
    if (admin.email === "super@admin.com" || admin.id === sessionStorage.getItem('super_admin_id')) {
      alert("Super Admin não pode ser apagado");
      return;
    }
    
    // Apenas Super Admin pode apagar
    if (currentUser?.role !== 'super_admin') {
      alert("Apenas o Super Admin pode apagar administradores");
      return;
    }
    
    if (window.confirm(`Tem certeza que deseja excluir o administrador "${admin.full_name}"?`)) {
      try {
        await Admin.delete(admin.id);
        loadAdmins();
      } catch (error: unknown) {
        console.error("Erro ao excluir administrador:", error);
        alert("Erro ao excluir administrador");
      }
    }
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
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Administradores
            </h1>
            <p className="text-slate-600">
              Gerencie os administradores do sistema (acesso somente visualização)
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingAdmin(null);
              setFormData({ full_name: "", email: "", password: "", status: "active" });
              setShowForm(true);
            }}
            className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Novo Administrador
          </Button>
        </div>

        {/* Info Card */}
        <Card className="mb-6 bg-amber-50 border-amber-200">
          <CardContent className="p-4">
            <p className="text-amber-800 text-sm">
              <strong>Importante:</strong> Administradores têm acesso a todas as áreas do sistema, 
              porém apenas para <strong>visualização</strong>. Eles não podem cadastrar, editar ou excluir dados.
            </p>
          </CardContent>
        </Card>

        {/* Admins Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {admins.map((admin) => (
              <motion.div
                key={admin.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="h-full shadow-lg hover:shadow-xl transition-all duration-300 border-0 bg-white">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-[#007066] to-[#005a52] rounded-xl flex items-center justify-center">
                          <Users className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{admin.full_name}</CardTitle>
                          <p className="text-sm text-slate-500 flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {admin.email}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {admin.last_login && (
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Último login: {new Date(admin.last_login).toLocaleString('pt-BR')}
                      </p>
                    )}
                    
                    <div className="flex justify-between items-center pt-4 border-t">
                      <Badge className={
                        admin.status === "active" 
                          ? "bg-green-100 text-green-800" 
                          : "bg-red-100 text-red-800"
                      }>
                        {admin.status === "active" ? "Ativo" : "Inativo"}
                      </Badge>
                      <div className="flex gap-1">
                         {currentUser?.role === 'super_admin' && (
                           <>
                             <Button
                               variant="ghost"
                               size="sm"
                               onClick={() => handleEdit(admin)}
                               className="hover:bg-blue-50"
                             >
                               <Edit className="w-4 h-4" />
                             </Button>
                             {admin.email !== "super@admin.com" && admin.id !== sessionStorage.getItem('super_admin_id') && (
                               <Button
                                 variant="ghost"
                                 size="sm"
                                 onClick={() => handleDelete(admin)}
                                 className="hover:bg-red-50 text-red-600"
                               >
                                 <Trash2 className="w-4 h-4" />
                               </Button>
                             )}
                           </>
                         )}
                       </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {admins.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              Nenhum administrador cadastrado
            </h3>
            <p className="text-slate-500">
              Comece cadastrando o primeiro administrador
            </p>
          </div>
        )}

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingAdmin ? "Editar Administrador" : "Novo Administrador"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="full_name">Nome Completo *</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">
                  Senha {editingAdmin ? "(deixe em branco para manter)" : "*"}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!editingAdmin}
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="inactive">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-[#007066] hover:bg-[#005a52]">
                  {editingAdmin ? "Salvar" : "Cadastrar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}