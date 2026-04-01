import React, { useState, useEffect } from "react";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service"; // Added import for Service
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { UserCheck, Plus, Search, Edit, Phone, Mail, Stethoscope, User, Link2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import ProfessionalForm from "../components/clinic/ProfessionalForm";
import VincularProfissionalForm from "../components/clinic/VincularProfissionalForm";

export default function Professionals() {
  const [professionals, setProfessionals] = useState([]);
  const [allServices, setAllServices] = useState([]); // Added new state for allServices
  const [filteredProfessionals, setFilteredProfessionals] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState(null);
  const [showVincularForm, setShowVincularForm] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedProfessionalProfile, setSelectedProfessionalProfile] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterProfessionals();
  }, [professionals, searchTerm]);

  const loadData = async () => {
    try {
      const sessionUser = JSON.parse(sessionStorage.getItem('clinic_user'));
      setUser(sessionUser);
      
      if (sessionUser?.clinic_id) {
        // Fetch both professionals and active services concurrently
        const allProfessionalsData = await Professional.list("-created_date");
        
        // Filtra profissionais que atendem nesta clínica (suporta clinic_ids array e clinic_id string)
        const professionalsData = allProfessionalsData.filter(prof => {
          if (Array.isArray(prof.clinic_ids)) {
            return prof.clinic_ids.includes(sessionUser.clinic_id);
          }
          return prof.clinic_id === sessionUser.clinic_id;
        });
        
        const servicesData = await Service.filter({ clinic_id: sessionUser.clinic_id, status: "ativo" });
        
        // Enrich professionals with work hour information
        const enrichedProfessionals = professionalsData.map(prof => ({
          ...prof,
          hasWorkHours: prof.work_hours && Object.values(prof.work_hours).some(day => day.active),
          activeDays: prof.work_hours ? Object.entries(prof.work_hours)
            .filter(([, day]) => day.active)
            .map(([dayKey, ]) => dayKey) : []
        }));

        setProfessionals(enrichedProfessionals);
        setAllServices(servicesData); // Set the fetched services
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const filterProfessionals = () => {
    if (!searchTerm) {
      setFilteredProfessionals(professionals);
      return;
    }

    const filtered = professionals.filter(professional =>
      professional.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      professional.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
      professional.crm.includes(searchTerm) ||
      professional.phone.includes(searchTerm) ||
      professional.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProfessionals(filtered);
  };

  const handleSaveProfessional = async (professionalData) => {
    try {
      // Mantém as clínicas existentes se estiver editando
      let finalClinicIds = professionalData.clinic_ids || [];
      if (editingProfessional && editingProfessional.clinic_ids) {
        finalClinicIds = editingProfessional.clinic_ids;
      } else if (!finalClinicIds.length) {
        finalClinicIds = [user.clinic_id];
      }

      const dataWithClinic = {
        ...professionalData,
        clinica_origem_id: user.clinic_id, // Adiciona a clínica de origem
        clinic_ids: finalClinicIds
      };

      console.log("Salvando profissional com dados:", dataWithClinic);

      let professionalId;

      if (editingProfessional) {
        await Professional.update(editingProfessional.id, dataWithClinic);
        professionalId = editingProfessional.id;
      } else {
        const newProfessional = await Professional.create(dataWithClinic);
        professionalId = newProfessional.id;
      }
      
      // Atualiza os procedimentos APENAS da clínica atual
      const selectedServices = professionalData.services || [];
      const allServicesOfCurrentClinic = await Service.filter({ clinic_id: user.clinic_id });
      
      // Busca serviços anteriores APENAS da clínica atual
      const previousServicesFromCurrentClinic = editingProfessional?.services 
        ? allServicesOfCurrentClinic.filter(s => editingProfessional.services.includes(s.id)).map(s => s.id)
        : [];
      
      for (const service of allServicesOfCurrentClinic) {
        const currentProfessionals = service.professionals || [];
        const wasSelected = previousServicesFromCurrentClinic.includes(service.id);
        const isSelected = selectedServices.includes(service.id);
        
        if (isSelected && !currentProfessionals.includes(professionalId)) {
          // Adiciona o profissional ao procedimento
          await Service.update(service.id, {
            valor_total: service.valor_total || 0,
            valor_clinica: service.valor_clinica || 0,
            professionals: [...currentProfessionals, professionalId]
          });
        } else if (!isSelected && wasSelected && currentProfessionals.includes(professionalId)) {
          // Remove o profissional do procedimento
          await Service.update(service.id, {
            valor_total: service.valor_total || 0,
            valor_clinica: service.valor_clinica || 0,
            professionals: currentProfessionals.filter(id => id !== professionalId)
          });
        }
      }
      
      console.log("Profissional salvo com sucesso!");
      setShowForm(false);
      setEditingProfessional(null);
      await loadData();
    } catch (error) {
      console.error("Erro ao salvar profissional:", error);
      alert("Erro ao salvar profissional: " + error.message);
    }
  };

  const handleEditProfessional = (professional) => {
    setEditingProfessional(professional);
    setShowForm(true);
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
              Prestadores
            </h1>
            <p className="text-slate-600">
              Gerencie o cadastro de prestadores da clínica
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowVincularForm(true)}
              variant="outline"
              className="border-[#007066] text-[#007066] hover:bg-emerald-50"
            >
              <Link2 className="w-5 h-5 mr-2" />
              Vincular Profissional Médico (CPF)
            </Button>
            <Button
              onClick={() => { setEditingProfessional(null); setShowForm(true); }}
              className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Cadastrar Recepção
            </Button>
          </div>
        </div>

        {/* Search */}
        <Card className="mb-8 shadow-lg">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <Input
                placeholder="Buscar por nome, especialidade, CRM, telefone ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Professionals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredProfessionals.map((professional) => (
              <motion.div
                key={professional.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="h-full shadow-lg hover:shadow-xl transition-all duration-300 border-0 bg-white cursor-pointer" onClick={() => setSelectedProfessionalProfile(professional)}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        {professional.photo_url ? (
                          <img
                            src={professional.photo_url}
                            alt={professional.full_name}
                            className="w-12 h-12 rounded-xl object-cover border-2 border-purple-100"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl flex items-center justify-center">
                            <UserCheck className="w-6 h-6 text-white" />
                          </div>
                        )}
                        <div>
                          <CardTitle className="text-lg">{professional.full_name}</CardTitle>
                          <p className="text-sm text-slate-500">{professional.specialty}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditProfessional(professional);
                        }}
                        className="hover:bg-purple-50"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Stethoscope className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-600">CRM: {professional.crm}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-600">{professional.phone}</span>
                      </div>
                      {professional.email && (
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-600">{professional.email}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t">
                      <Badge className={
                        professional.status === "ativo"
                          ? "bg-green-100 text-green-800 border-green-200"
                          : professional.status === "ferias"
                          ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                          : "bg-red-100 text-red-800 border-red-200"
                      }>
                        {professional.status === "ativo" ? "Ativo" : 
                         professional.status === "ferias" ? "Férias" : "Inativo"}
                      </Badge>
                    </div>

                    {professional.user_category === "profissional_medico" && (
                       professional.hasWorkHours ? (
                         <div className="bg-purple-50 rounded-lg p-3">
                           <p className="text-xs text-purple-600 font-medium mb-1">Horários configurados</p>
                           <p className="text-sm text-slate-700">
                             {professional.activeDays.length} dia{professional.activeDays.length !== 1 ? 's' : ''} por semana
                           </p>
                         </div>
                       ) : (
                         <div className="bg-orange-50 rounded-lg p-3">
                           <p className="text-xs text-orange-600 font-medium mb-1">Horários não configurados</p>
                           <p className="text-sm text-slate-700">Configure os horários de atendimento</p>
                         </div>
                       )
                     )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredProfessionals.length === 0 && (
          <div className="text-center py-12">
            <UserCheck className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              {searchTerm ? "Nenhum prestador encontrado" : "Nenhum prestador cadastrado"}
            </h3>
            <p className="text-slate-500">
              {searchTerm
                 ? "Tente ajustar os termos de busca"
                 : "Comece cadastrando seu primeiro prestador"
               }
            </p>
          </div>
        )}

        {/* Vincular Profissional Dialog */}
        <Dialog open={showVincularForm} onOpenChange={setShowVincularForm}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                 <Link2 className="w-5 h-5 text-[#007066]" />
                 Vincular Prestador à Clínica
               </DialogTitle>
            </DialogHeader>
            <VincularProfissionalForm
              clinicId={user?.clinic_id}
              onSuccess={() => { setShowVincularForm(false); loadData(); }}
              onCancel={() => setShowVincularForm(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Professional Form Dialog */}
         <Dialog open={showForm} onOpenChange={setShowForm}>
           <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
             <DialogHeader>
               <DialogTitle>
                 {editingProfessional ? "Editar Prestador" : "Novo Prestador"}
               </DialogTitle>
             </DialogHeader>
             <ProfessionalForm
               professional={editingProfessional}
               onSave={handleSaveProfessional}
               onCancel={() => {
                 setShowForm(false);
                 setEditingProfessional(null);
               }}
               allServices={allServices}
               currentClinicId={user?.clinic_id}
               isClinicView={true}
             />
           </DialogContent>
         </Dialog>

         {/* Professional Profile Dialog */}
         <Dialog open={!!selectedProfessionalProfile} onOpenChange={(open) => !open && setSelectedProfessionalProfile(null)}>
           <DialogContent className="max-w-md">
             <DialogHeader>
               <DialogTitle>Perfil do Prestador</DialogTitle>
             </DialogHeader>
             {selectedProfessionalProfile && (
               <div className="space-y-4">
                 <div className="flex flex-col items-center gap-3 pb-4 border-b">
                   {selectedProfessionalProfile.photo_url ? (
                     <img
                       src={selectedProfessionalProfile.photo_url}
                       alt={selectedProfessionalProfile.full_name}
                       className="w-24 h-24 rounded-full object-cover border-4 border-purple-100"
                     />
                   ) : (
                     <div className="w-24 h-24 bg-gradient-to-r from-purple-600 to-purple-700 rounded-full flex items-center justify-center">
                       <UserCheck className="w-12 h-12 text-white" />
                     </div>
                   )}
                   <div className="text-center">
                     <h3 className="text-lg font-bold text-slate-900">{selectedProfessionalProfile.full_name}</h3>
                     <p className="text-sm text-slate-500">{selectedProfessionalProfile.specialty}</p>
                   </div>
                 </div>

                 <div className="space-y-3">
                   {selectedProfessionalProfile.crm && (
                     <div className="flex items-center gap-2 text-sm">
                       <Stethoscope className="w-4 h-4 text-slate-400" />
                       <span className="text-slate-700">CRM: {selectedProfessionalProfile.crm}</span>
                     </div>
                   )}
                   <div className="flex items-center gap-2 text-sm">
                     <Phone className="w-4 h-4 text-slate-400" />
                     <span className="text-slate-700">{selectedProfessionalProfile.phone}</span>
                   </div>
                   {selectedProfessionalProfile.email && (
                     <div className="flex items-center gap-2 text-sm">
                       <Mail className="w-4 h-4 text-slate-400" />
                       <span className="text-slate-700">{selectedProfessionalProfile.email}</span>
                     </div>
                   )}
                   <div className="flex items-center gap-2 text-sm pt-2">
                     <Badge className={
                       selectedProfessionalProfile.status === "ativo"
                         ? "bg-green-100 text-green-800"
                         : selectedProfessionalProfile.status === "ferias"
                         ? "bg-yellow-100 text-yellow-800"
                         : "bg-red-100 text-red-800"
                     }>
                       {selectedProfessionalProfile.status === "ativo" ? "Ativo" : 
                        selectedProfessionalProfile.status === "ferias" ? "Férias" : "Inativo"}
                     </Badge>
                   </div>
                 </div>

                 {selectedProfessionalProfile.hasWorkHours && (
                   <div className="bg-purple-50 rounded-lg p-3 mt-4">
                     <p className="text-xs text-purple-600 font-medium mb-1">Horários configurados</p>
                     <p className="text-sm text-slate-700">
                       {selectedProfessionalProfile.activeDays.length} dia{selectedProfessionalProfile.activeDays.length !== 1 ? 's' : ''} por semana
                     </p>
                   </div>
                 )}

                 {selectedProfessionalProfile.user_category === "profissional_medico" && selectedProfessionalProfile.valor_prestador > 0 && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs text-blue-600 font-medium mb-1">Valor do Prestador</p>
                    <p className="text-sm text-slate-700 font-semibold">
                      {(selectedProfessionalProfile.valor_prestador || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </p>
                  </div>
                 )}

                 <Button
                   onClick={() => {
                     handleEditProfessional(selectedProfessionalProfile);
                     setSelectedProfessionalProfile(null);
                   }}
                   className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800"
                 >
                   <Edit className="w-4 h-4 mr-2" />
                   Editar Prestador
                   </Button>
               </div>
             )}
           </DialogContent>
         </Dialog>
        </div>
        </div>
        );
        }