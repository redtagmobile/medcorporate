import { useState, useEffect } from "react";
import { Patient } from "@/entities/Patient";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Search, Phone, Mail, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

type ClinicUser = { clinic_id?: string };

type PatientRow = {
  id: string;
  full_name: string;
  cpf?: string;
  phone?: string;
  email?: string;
  birth_date?: string;
  status?: string;
  gender?: string;
  medical_notes?: string;
};

export default function RecepPacientes() {
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<PatientRow[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [patients, searchTerm]);

  const loadData = async () => {
    try {
      let sessionUser: ClinicUser | null = null;
      try {
        const raw = sessionStorage.getItem("clinic_user");
        if (raw) sessionUser = JSON.parse(raw) as ClinicUser;
      } catch {
        sessionUser = null;
      }
      setUser(sessionUser);

      if (sessionUser?.clinic_id) {
        const patientsData = await Patient.filter(
          { clinic_id: sessionUser.clinic_id },
          "-created_date"
        );
        setPatients(patientsData as PatientRow[]);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados de pacientes:", error);
    }
    setLoading(false);
  };

  const filterPatients = () => {
    if (!searchTerm) {
      setFilteredPatients(patients);
      return;
    }

    const q = searchTerm.toLowerCase();
    const filtered = patients.filter(
      (patient) =>
        patient.full_name.toLowerCase().includes(q) ||
        (patient.cpf ?? "").includes(searchTerm) ||
        (patient.phone ?? "").includes(searchTerm) ||
        patient.email?.toLowerCase().includes(q)
    );
    setFilteredPatients(filtered);
  };

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Pacientes
            </h1>
            <p className="text-slate-600">
              Visualize o cadastro de pacientes da clínica
            </p>
          </div>
        </div>

        {/* Search */}
        <Card className="mb-8 shadow-lg">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <Input
                placeholder="Buscar por nome, CPF, telefone ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Patients Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredPatients.map((patient) => (
              <motion.div
                key={patient.id}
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
                        <div className="w-12 h-12 bg-gradient-to-r from-orange-600 to-orange-700 rounded-xl flex items-center justify-center">
                          <Users className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{patient.full_name}</CardTitle>
                          <p className="text-sm text-slate-500">
                            {patient.birth_date && `${calculateAge(patient.birth_date)} anos`}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-600">{patient.phone}</span>
                      </div>
                      {patient.email && (
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-600">{patient.email}</span>
                        </div>
                      )}
                      {patient.birth_date && (
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-600">
                            {format(new Date(patient.birth_date), "dd/MM/yyyy")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t">
                      <div className="flex justify-between items-center">
                        <Badge className={
                          patient.status === "ativo"
                            ? "bg-green-100 text-green-800 border-green-200"
                            : "bg-red-100 text-red-800 border-red-200"
                        }>
                          {patient.status === "ativo" ? "Ativo" : "Inativo"}
                        </Badge>
                        {patient.gender && (
                          <span className="text-xs text-slate-500 capitalize">
                            {patient.gender}
                          </span>
                        )}
                      </div>
                    </div>

                    {patient.medical_notes && (
                      <div className="bg-blue-50 rounded-lg p-3">
                        <p className="text-xs text-blue-600 font-medium mb-1">Observações:</p>
                        <p className="text-sm text-slate-700 line-clamp-2">
                          {patient.medical_notes}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredPatients.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              {searchTerm ? "Nenhum paciente encontrado" : "Nenhum paciente cadastrado"}
            </h3>
            <p className="text-slate-500">
              {searchTerm
                ? "Tente ajustar os termos de busca"
                : "Nenhum paciente cadastrado nesta clínica"
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
}