import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/entities/User";
import { ClinicUser } from "@/entities/ClinicUser";
import { Clinic } from "@/entities/Clinic";
import { Professional } from "@/entities/Professional";
import { Patient } from "@/entities/Patient"; // Import Patient entity
import {
  Building2,
  Calendar,
  Users,
  UserCheck,
  Stethoscope,
  Settings,
  BarChart3,
  Menu,
  LogOut,
  Shield,
  Home,
  FileText,
  DollarSign,
  ClipboardList,
  Pill,
  FileCheck,
  Activity,
  Package,
  PieChart,
  History
} from "lucide-react";
import { Appointment } from "@/entities/Appointment";
import { differenceInDays } from "date-fns";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import ProfessionalProfileModal from "@/components/professional/ProfessionalProfileModal";

const CLINIC_PAGES = [
  "AcessoClinica",
  "AcessoRecepcao",
  "ClinicDashboard",
  "DashboardRecepcao",
  "Appointments",
  "Patients",
  "Professionals",
  "Services",
  "Produtos",
  "ClinicConvenios",
  "Acompanhamentos",
  "Atendimento",
  "Atendimentos",
  "Evolucoes",
  "ModelosAnamnese",
  "Faturamento",
  "Financeiro",
  "Receitas",
  "Atestados",
  "Pacotes",
  "ClinicUsuarios",
  "Recepcao",
  "RecepProdutos",
  "ProfissionalComissoes",
];

const ADMIN_PAGES = [
  "Dashboard",
  "AdminClinics",
  "AdminConvenios",
  "AdminProfissionais",
  "AdminProcedimentos",
  "AdminAcompanhamentos",
  "AdminAtestados",
  "AdminRelatorios",
  "AdminHistorico",
  "AdminUsuarios",
  "AdminSettings",
  "AcessoAdmin",
];

const PROFESSIONAL_PAGES = [
  "AcessoProfissional",
  "ProfessionalDashboard",
  "ProfessionalAgenda",
  "ProfessionalAcompanhamentos",
  "ProfessionalAtendimentos",
  "ProfessionalEvolucoes",
  "ProfessionalReceitas",
  "ProfessionalAtestados",
  "ProfessionalModelos",
  "ProfessionalClinicas",
  "Atendimento",
];

const PATIENT_PAGES = [
  "AcessoPaciente",
  "PatientDashboard",
  "PatientAppointments",
  "PatientReceitas",
  "PatientAtestados",
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [overdueCount, setOverdueCount] = useState(0);
  const [professionalClinics, setProfessionalClinics] = useState([]);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef(null);
  const [pendingProfessionalsCount, setPendingProfessionalsCount] = useState(0);
  const [showProfessionalProfile, setShowProfessionalProfile] = useState(false);
  const [appointmentNotificationsCount, setAppointmentNotificationsCount] = useState(0);

  const checkAuthentication = useCallback(async () => {
    setLoading(true);

    // ZERO: Se for página de acesso ou cadastro do paciente
    if (currentPageName === "AcessoPaciente" || currentPageName === "CadastroPaciente") {
      const sessionUser = sessionStorage.getItem('patient_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);
          const patient = await Patient.filter({
            id: userData.id,
            status: "ativo"
          });

          if (patient.length > 0) {
            // No user_type needed here, as it's just for access check
            setUser(patient[0]);
            setIsAuthenticated(true);
          } else {
            sessionStorage.removeItem('patient_user');
            setIsAuthenticated(false);
            setUser(null);
          }
        } catch (error) {
          console.error("Erro ao verificar paciente:", error);
          sessionStorage.removeItem('patient_user');
          setIsAuthenticated(false);
          setUser(null);
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
      setLoading(false);
      return;
    }

    // PRIMEIRO: Se for página de acesso do profissional, verifica apenas login do profissional
    if (currentPageName === "AcessoProfissional") {
      const sessionUser = sessionStorage.getItem('professional_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);
          const professional = await Professional.filter({
            id: userData.id,
            status: "ativo"
          });

          if (professional.length > 0) {
            setUser(professional[0]);
            setIsAuthenticated(true);
          } else {
            sessionStorage.removeItem('professional_user');
            setIsAuthenticated(false);
            setUser(null);
          }
        } catch (error) {
          console.error("Erro ao verificar profissional:", error);
          sessionStorage.removeItem('professional_user');
          setIsAuthenticated(false);
          setUser(null);
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
      setLoading(false);
      return;
    }

    // SEGUNDO: Para a página de ATENDIMENTO, verifica ambas as sessões (profissional OU clínica)
    if (currentPageName === "Atendimento") {
      // Primeiro tenta profissional
      const professionalSession = sessionStorage.getItem('professional_user');
      if (professionalSession) {
        try {
          const userData = JSON.parse(professionalSession);
          const professional = await Professional.filter({
            id: userData.id,
            status: "ativo"
          });

          if (professional.length > 0) {
            const professionalData = { ...professional[0], user_type: 'professional' };
            setUser(professionalData);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          } else {
            sessionStorage.removeItem('professional_user');
          }
        } catch (error) {
          console.error("Erro ao verificar profissional para atendimento:", error);
          sessionStorage.removeItem('professional_user');
        }
      }

      // Se não é profissional, tenta usuário da clínica
      const clinicSession = sessionStorage.getItem('clinic_user');
      if (clinicSession) {
        try {
          const userData = JSON.parse(clinicSession);
          const clinicUser = await ClinicUser.filter({
            id: userData.id,
            status: "active"
          });

          if (clinicUser.length > 0) {
            const fetchedUser = clinicUser[0];
            const clinicData = await Clinic.filter({ id: fetchedUser.clinic_id });
            setUser(fetchedUser);
            setClinic(clinicData[0]);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          } else {
            sessionStorage.removeItem('clinic_user');
          }
        } catch (error) {
          console.error("Erro ao verificar usuário da clínica para atendimento:", error);
          sessionStorage.removeItem('clinic_user');
        }
      }

      // Se chegou aqui, nenhuma sessão é válida para atendimento
      console.log("Nenhuma sessão válida encontrada para a página de atendimento");
      navigate(createPageUrl("AcessoClinica")); // Default para login da clínica
      setLoading(false);
      return;
    }

    // TERCEIRO: Para páginas do painel do paciente
    if (PATIENT_PAGES.includes(currentPageName)) {
      const sessionUser = sessionStorage.getItem('patient_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);
          const patient = await Patient.filter({
            id: userData.id,
            status: "ativo"
          });

          if (patient.length > 0) {
            const patientData = { ...patient[0], user_type: 'patient' };
            setUser(patientData);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          } else {
            sessionStorage.removeItem('patient_user');
          }
        } catch (error) {
          console.error("Erro ao verificar paciente:", error);
          sessionStorage.removeItem('patient_user');
        }
      }
      navigate(createPageUrl("AcessoPaciente"));
      setLoading(false);
      return;
    }

    // QUARTO: Para páginas do painel do profissional, verifica sessão do profissional
    if (PROFESSIONAL_PAGES.includes(currentPageName)) {
      const sessionUser = sessionStorage.getItem('professional_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);
          const professional = await Professional.filter({
            id: userData.id,
            status: "ativo"
          });

          if (professional.length > 0) {
            // Verifica se é recepcionista profissional
            if (professional[0].user_category === 'profissional_recepcao') {
              navigate(createPageUrl("AcessoRecepcao"));
              setLoading(false);
              return;
            }
            // Marca como professional para o layout
            const professionalData = { ...professional[0], user_type: 'professional' };
            setUser(professionalData);
            
            // Carrega as clínicas do profissional
            if (professional[0].clinic_ids && professional[0].clinic_ids.length > 0) {
              try {
                const clinicsData = await Clinic.filter({
                  id: { $in: professional[0].clinic_ids }
                });
                setProfessionalClinics(clinicsData);
              } catch (error) {
                console.error("Erro ao carregar clínicas do profissional:", error);
              }
            }
            
            setIsAuthenticated(true);
            setLoading(false);
            return;
          } else {
            sessionStorage.removeItem('professional_user');
          }
        } catch (error) {
          console.error("Erro ao verificar professional:", error);
          sessionStorage.removeItem('professional_user');
        }
      }

      // Se não tem sessão válida de professional, redireciona para login do professional
      navigate(createPageUrl("AcessoProfissional"));
      setLoading(false);
      return;
    }

    // QUINTO: Se for a página de acesso da recepção, verifica apenas login da recepção
    if (currentPageName === "AcessoRecepcao") {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // QUINTO-A: Para a página Recepcao, verifica sessão de recepção
    if (currentPageName === "Recepcao" || currentPageName === "RecepProdutos") {
      const clinicSession = sessionStorage.getItem('clinic_user');
      if (clinicSession) {
        try {
          const userData = JSON.parse(clinicSession);
          if (userData.user_category === "recepcao") {
            setUser(userData);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          }
        } catch (error) {
          console.error("Erro ao verificar usuário de recepção:", error);
        }
      }
      navigate(createPageUrl("AcessoRecepcao"));
      setLoading(false);
      return;
    }

    // QUINTO-B: Se for a página de acesso da clínica, verifica apenas login da clínica
    if (currentPageName === "AcessoClinica") {
      const sessionUser = sessionStorage.getItem('clinic_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);

          // Verifica se o usuário ainda existe e está ativo
          const clinicUser = await ClinicUser.filter({
            id: userData.id,
            status: "active"
          });

          if (clinicUser.length > 0) {
            const fetchedUser = clinicUser[0];
            const clinicData = await Clinic.filter({ id: fetchedUser.clinic_id });

            setUser(fetchedUser);
            setClinic(clinicData[0]);
            setIsAuthenticated(true);
          } else {
            // Usuário não encontrado ou inativo, remove sessão inválida
            sessionStorage.removeItem('clinic_user');
            setIsAuthenticated(false);
            setUser(null);
            setClinic(null);
          }
        } catch (error) {
          console.error("Erro ao verificar usuário da clínica na sessão:", error);
          sessionStorage.removeItem('clinic_user');
          setIsAuthenticated(false);
          setUser(null);
          setClinic(null);
        }
      } else {
        // Não há usuário na sessão, então não está autenticado para o acesso da clínica
        setIsAuthenticated(false);
        setUser(null);
        setClinic(null);
      }
      setLoading(false);
      return;
    }

    // SEXTO: Para páginas do painel da clínica (ClinicDashboard, Appointments, etc.)
    if (CLINIC_PAGES.includes(currentPageName)) {
      const sessionUser = sessionStorage.getItem('clinic_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);

          // Se for usuário de recepção, aceita a sessão diretamente sem verificar ClinicUser
          if (userData.user_category === "recepcao") {
            setUser(userData);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          }

          // Verifica se o usuário ainda existe e está ativo
          const clinicUser = await ClinicUser.filter({
            id: userData.id,
            status: "active"
          });

          if (clinicUser.length > 0) {
            const fetchedUser = clinicUser[0];
            const clinicData = await Clinic.filter({ id: fetchedUser.clinic_id });

            setUser(fetchedUser);
            setClinic(clinicData[0]);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          } else {
            // Remove sessão inválida
            sessionStorage.removeItem('clinic_user');
            // If user not found/inactive, proceed to redirect
          }
        } catch (error) {
          console.error("Erro ao verificar usuário da clínica:", error);
          sessionStorage.removeItem('clinic_user');
          // If error, proceed to redirect
        }
      }

      // Se não tem sessão válida de clínica, redireciona para login da clínica
      navigate(createPageUrl("AcessoClinica"));
      setLoading(false);
      return;
    }

    // SÉTIMO: Se for a página de acesso do admin, permite acesso sem autenticação
    if (currentPageName === "AcessoAdmin") {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // OITAVO: Para todas as outras páginas (admin), verifica sessão do Super Admin ou Admin
    const superAdminAuth = sessionStorage.getItem('super_admin_authenticated');
    const adminUser = sessionStorage.getItem('admin_user');

    if (superAdminAuth === 'true') {
      setUser({ user_type: 'super_admin', full_name: 'Super Admin' });
      setIsAuthenticated(true);
    } else if (adminUser) {
      try {
        const adminData = JSON.parse(adminUser);
        setUser({ ...adminData, user_type: 'admin_viewer' });
        setIsAuthenticated(true);
      } catch (error) {
        console.error("Erro ao verificar admin:", error);
        sessionStorage.removeItem('admin_user');
        setIsAuthenticated(false);
        setUser(null);
      }
    } else {
      setIsAuthenticated(false);
      setUser(null);
    }
    setLoading(false);
    }, [currentPageName, navigate]);

  useEffect(() => {
    checkAuthentication();
  }, [checkAuthentication]);

  // Conta notificações de cancelamento de agendamentos
  useEffect(() => {
    const clinicSession = sessionStorage.getItem('clinic_user');
    if (!clinicSession) return;
    const sessionUser = JSON.parse(clinicSession);
    if (!sessionUser?.clinic_id) return;

    // Se está na página de Agendamentos, zera o badge e marca como visto
    if (currentPageName === "Appointments") {
      setAppointmentNotificationsCount(0);
      sessionStorage.setItem('appointments_notifications_dismissed', 'true');
      return;
    }

    // Se já foi visto nesta sessão, não mostra
    if (sessionStorage.getItem('appointments_notifications_dismissed') === 'true') {
      setAppointmentNotificationsCount(0);
      return;
    }

    // Verifica se há notificações de cancelamento não lidas
    // Por enquanto, usamos um localStorage simples para contar notificações
    const notificationCount = parseInt(sessionStorage.getItem('appointment_notifications_count') || '0');
    setAppointmentNotificationsCount(notificationCount);
  }, [isAuthenticated, currentPageName]);

  // Conta profissionais aguardando aprovação (apenas para Super Admin)
  useEffect(() => {
    const isSuperAdmin = sessionStorage.getItem('super_admin_authenticated') === 'true';
    if (!isSuperAdmin) {
      setPendingProfessionalsCount(0);
      return;
    }

    // Se está na página de AdminProfissionais e a aba de pendentes foi acessada
    if (currentPageName === "AdminProfissionais") {
      sessionStorage.setItem('professionals_badge_dismissed', 'true');
    }

    // Se já foi visto nesta sessão, não mostra
    if (sessionStorage.getItem('professionals_badge_dismissed') === 'true') {
      setPendingProfessionalsCount(0);
      return;
    }

    Professional.filter({ registration_status: "pendente" }).then(pendingProfs => {
      setPendingProfessionalsCount(pendingProfs.length);
    }).catch(() => {});
  }, [isAuthenticated, currentPageName]);

  const handlePhotoUpload = async () => {
    if (!photoFile) return;
    setUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append('file', photoFile);
      const uploadRes = await base44.integrations.Core.UploadFile({ file: photoFile });
      
      if (isPatientUser) {
        await Patient.update(user.id, { photo_url: uploadRes.file_url });
        setUser(prev => ({ ...prev, photo_url: uploadRes.file_url }));
      } else if (isClinicUser && clinic) {
        await Clinic.update(clinic.id, { photo_url: uploadRes.file_url });
        setClinic(prev => ({ ...prev, photo_url: uploadRes.file_url }));
      }
      
      setShowPhotoModal(false);
      setPhotoFile(null);
    } catch (error) {
      console.error("Erro ao fazer upload da foto:", error);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleLogout = async () => {
    if (user?.user_type === 'patient') {
      sessionStorage.removeItem('patient_user');
      setUser(null);
      setIsAuthenticated(false);
      navigate(createPageUrl("AcessoPaciente"));
    } else if (user?.user_type === 'professional') {
      // Logout do profissional
      sessionStorage.removeItem('professional_user');
      setUser(null);
      setIsAuthenticated(false);
      navigate(createPageUrl("AcessoProfissional"));
    } else if (user?.user_type === 'super_admin') {
      // Logout do Super Admin
      sessionStorage.removeItem('super_admin_authenticated');
      setUser(null);
      setIsAuthenticated(false);
      navigate(createPageUrl("AcessoAdmin"));
    } else if (user?.user_type === 'admin_viewer') {
      // Logout do Administrador (visualização)
      sessionStorage.removeItem('admin_user');
      setUser(null);
      setIsAuthenticated(false);
      navigate(createPageUrl("AcessoAdmin"));
    } else if (user && !user.user_type) {
      // Logout da clínica
      sessionStorage.removeItem('clinic_user');
      setUser(null);
      setClinic(null);
      setIsAuthenticated(false);
      navigate(createPageUrl("AcessoClinica"));
    }
  };

  const superAdminNavigation = [
            { title: "Dashboard", url: createPageUrl("Dashboard"), icon: Home },
            { title: "Gerenciar Clínicas", url: createPageUrl("AdminClinics"), icon: Building2 },
            { title: "Convênio", url: createPageUrl("AdminConvenios"), icon: Users },
            { title: "Prestadores", url: createPageUrl("AdminProfissionais"), icon: UserCheck, badge: pendingProfessionalsCount > 0 ? pendingProfessionalsCount : null },
            { title: "Procedimentos", url: createPageUrl("AdminProcedimentos"), icon: Stethoscope },
            { title: "MED CORPORATE", url: createPageUrl("AdminMedCorporate"), icon: Building2 },
            { title: "Prontuários", url: createPageUrl("AdminAcompanhamentos"), icon: Activity },
            { title: "Atestados", url: createPageUrl("AdminAtestados"), icon: FileCheck },
            { title: "Receitas", url: createPageUrl("AdminReceitas"), icon: Pill },
            { title: "Relatórios", url: createPageUrl("AdminRelatorios"), icon: PieChart },
            { title: "Administradores", url: createPageUrl("AdminUsuarios"), icon: Users },
            { title: "Histórico de Acesso", url: createPageUrl("AdminHistorico"), icon: History },
          ];

  const clinicNavigation = [
    { title: "Dashboard", url: createPageUrl("ClinicDashboard"), icon: BarChart3 },
    { title: "Agendamentos", url: createPageUrl("Appointments"), icon: Calendar, badge: appointmentNotificationsCount > 0 ? appointmentNotificationsCount : (overdueCount > 0 ? overdueCount : null) },
    { title: "Pacientes", url: createPageUrl("Patients"), icon: Users },
    { title: "Prestadores", url: createPageUrl("Professionals"), icon: UserCheck },
    { title: "Procedimentos", url: createPageUrl("Services"), icon: Stethoscope },
    { title: "Prontuários", url: createPageUrl("Acompanhamentos"), icon: Activity },
    { title: "Produtos", url: createPageUrl("Produtos"), icon: Package },
    { title: "Convênios", url: createPageUrl("ClinicConvenios"), icon: Building2 },
    { title: "Receitas / Prescrições", url: createPageUrl("Receitas"), icon: Pill },
    { title: "Atestados", url: createPageUrl("Atestados"), icon: FileCheck },
    { title: "Faturamento", url: createPageUrl("Faturamento"), icon: FileText },
  ];

  const recepcaoNavigation = [
    { title: "Agendamentos", url: createPageUrl("Appointments"), icon: Calendar },
    { title: "Pacientes", url: createPageUrl("RecepPacientes"), icon: Users },
    { title: "Prontuários", url: createPageUrl("Acompanhamentos"), icon: Activity },
    { title: "Serviços", url: createPageUrl("Services"), icon: Stethoscope },
    { title: "Produtos", url: createPageUrl("RecepProdutos"), icon: Package },
  ];

  const professionalNavigation = user?.user_category === 'profissional_recepcao' ? [
    { title: "Recepção", url: createPageUrl("Recepcao"), icon: Calendar },
    { title: "Agendamentos", url: createPageUrl("Appointments"), icon: Calendar },
  ] : [
    { title: "Dashboard", url: createPageUrl("ProfessionalDashboard"), icon: BarChart3 },
    { title: "Minha Agenda", url: createPageUrl("ProfessionalAgenda"), icon: Calendar },
    { title: "Meus Prontuários", url: createPageUrl("ProfessionalAcompanhamentos"), icon: Activity },
    { title: "Receitas / Prescrições", url: createPageUrl("ProfessionalReceitas"), icon: Pill },
    { title: "Meus Atestados", url: createPageUrl("ProfessionalAtestados"), icon: FileCheck },
    { title: "Minhas Clínicas", url: createPageUrl("ProfessionalClinicas"), icon: Building2 },
  ];

  const patientNavigation = [
    { title: "Início", url: createPageUrl("PatientDashboard"), icon: Home },
    { title: "Meus Agendamentos", url: createPageUrl("PatientAppointments"), icon: Calendar },
    { title: "Minhas Prescrições", url: createPageUrl("PatientReceitas"), icon: Pill },
    { title: "Meus Atestados", url: createPageUrl("PatientAtestados"), icon: FileCheck },
  ];

  // Determine user type for layout and navigation
  const isPatientUser = user?.user_type === 'patient';
  const isProfessionalUser = user?.user_type === 'professional';
  const isSuperAdminUser = user?.user_type === "super_admin";
  const isAdminViewer = user?.user_type === "admin_viewer";
  const isRecepcaoUser = (user && !user.user_type && user.user_category === 'recepcao') || (user?.user_type === 'professional' && user?.user_category === 'profissional_recepcao');
  const isClinicUser = user && !user.user_type && user.user_category !== 'recepcao'; // Clinic user has no 'user_type' set

  // Navigation for admin_viewer (same as super_admin but without AdminUsuarios)
  const adminViewerNavigation = [
    { title: "Dashboard", url: createPageUrl("Dashboard"), icon: Home },
    { title: "Gerenciar Clínicas", url: createPageUrl("AdminClinics"), icon: Building2 },
    { title: "Convênio", url: createPageUrl("AdminConvenios"), icon: Users },
    { title: "Profissionais", url: createPageUrl("AdminProfissionais"), icon: UserCheck },
    { title: "Procedimentos", url: createPageUrl("AdminProcedimentos"), icon: Stethoscope },
    { title: "Prontuários", url: createPageUrl("AdminAcompanhamentos"), icon: Activity },
    { title: "Atestados", url: createPageUrl("AdminAtestados"), icon: FileCheck },
    { title: "Receitas", url: createPageUrl("AdminReceitas"), icon: Pill },
    { title: "Relatórios", url: createPageUrl("AdminRelatorios"), icon: PieChart },
    { title: "Histórico de Acesso", url: createPageUrl("AdminHistorico"), icon: History },
  ];

  let navigation = [];
  if (isPatientUser) {
    navigation = patientNavigation;
  } else if (isProfessionalUser) {
    navigation = professionalNavigation;
  } else if (isRecepcaoUser) {
    navigation = recepcaoNavigation;
  } else if (isClinicUser) {
    navigation = clinicNavigation;
  } else if (isSuperAdminUser) {
    navigation = superAdminNavigation;
  } else if (isAdminViewer) {
    navigation = adminViewerNavigation;
  }

  // Handle unauthenticated access to login pages - return children without layout (don't wait for loading)
  if (currentPageName === "AcessoPaciente" || currentPageName === "CadastroPaciente" || currentPageName === "CadastroProfissional" || currentPageName === "CadastroProfissionalSaude" || currentPageName === "CadastroTipo" || currentPageName === "AcessoClinica" || currentPageName === "AcessoProfissional" || currentPageName === "AcessoRecepcao" || currentPageName === "AcessoAdmin") {
    return children;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  if (!isAuthenticated && currentPageName === "Recepcao") {
    return null;
  }
  // If the 'Atendimento' page is explicitly handled by the checkAuthentication
  // and we reached here with isAuthenticated=false, it means a redirect already happened.
  // So, if isAuthenticated is false for 'Atendimento', we should return null or handle redirection
  // gracefully as it means the checkAuthentication logic has already initiated a navigate.
  if (!isAuthenticated && currentPageName === "Atendimento") {
    return null; // or a simple loading state, as a redirect should be in progress
  }

  // Handle rendering authenticated user layouts
  if (isAuthenticated) {
    if (isPatientUser) {
      // Patient Layout
      return (
        <SidebarProvider>
          <div className="min-h-screen flex w-full bg-slate-50">
            <Sidebar className="border-r border-slate-200 bg-white">
              <SidebarHeader className="border-b border-slate-100 p-6">
                    <div className="flex items-center gap-3">
                      <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
                        alt="MED Corporate" 
                        className="w-10 h-10 object-contain"
                      />
                      <div>
                        <h2 className="font-bold text-slate-900 text-lg">MED CORPORATE</h2>
                        <p className="text-xs text-slate-500">
                          {user?.clinic_name || "Portal do Paciente"}
                        </p>
                      </div>
                    </div>
                  </SidebarHeader>

              <SidebarContent className="p-4">
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                    Navegação
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {navigation.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`hover:bg-emerald-50 hover:text-[#007066] transition-all duration-200 rounded-xl mb-1 ${
                              location.pathname === item.url
                                ? 'bg-gradient-to-r from-emerald-50 to-emerald-100 text-[#007066] shadow-sm border-l-4 border-[#007066]'
                                : 'text-slate-600'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              </SidebarContent>

              <SidebarFooter className="border-t border-slate-100 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <button onClick={() => setShowPhotoModal(true)} className="hover:opacity-70 transition-opacity">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user?.photo_url} alt={user?.full_name} />
                      <AvatarFallback className="bg-gradient-to-r from-emerald-100 to-emerald-200 text-[#007066] font-semibold">
                        {user?.full_name?.charAt(0)?.toUpperCase() || "P"}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">
                      {user?.full_name || "Paciente"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full justify-start text-slate-600 hover:text-red-600 hover:border-red-200"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </Button>
              </SidebarFooter>
            </Sidebar>

            <main className="flex-1 flex flex-col overflow-hidden">
              <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-xl transition-colors duration-200" />
                    <h1 className="text-xl font-bold text-slate-900">MED CORPORATE</h1>
                </div>
              </header>

              <div className="flex-1 overflow-auto bg-slate-50">
                {children}
              </div>
            </main>
          </div>
        </SidebarProvider>
      );
    }

    if (isRecepcaoUser) {
      const clinicName = user?.clinic_name || sessionStorage.getItem('recepcao_clinic_name') || "Recepção";
      
      return (
        <SidebarProvider>
          <div className="min-h-screen flex w-full bg-slate-50">
            <Sidebar className="border-r border-slate-200 bg-white">
              <SidebarHeader className="border-b border-slate-100 p-6">
                <div className="flex items-center gap-3">
                  <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" alt="MED Corporate" className="w-10 h-10 object-contain" />
                  <div>
                    <h2 className="font-bold text-slate-900 text-lg">MED CORPORATE</h2>
                    <p className="text-xs text-slate-500">{clinicName}</p>
                  </div>
                </div>
              </SidebarHeader>
              <SidebarContent className="p-4">
                {clinicName && (
                  <div className="mb-4 p-3 bg-orange-50 rounded-lg border border-orange-100">
                    <p className="text-sm font-medium text-slate-900">{clinicName}</p>
                  </div>
                )}
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">Navegação</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {navigation.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton asChild className={`hover:bg-orange-50 hover:text-orange-700 transition-all duration-200 rounded-xl mb-1 ${location.pathname === item.url ? 'bg-gradient-to-r from-orange-50 to-orange-100 text-orange-700 shadow-sm border-l-4 border-orange-500' : 'text-slate-600'}`}>
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              </SidebarContent>
              <SidebarFooter className="border-t border-slate-100 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={clinic?.photo_url} alt={clinic?.name} />
                    <AvatarFallback className="bg-orange-100 text-orange-700 font-semibold">{user?.full_name?.charAt(0)?.toUpperCase() || "R"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">{user?.full_name || "Recepção"}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={handleLogout} className="w-full justify-start text-slate-600 hover:text-red-600 hover:border-red-200">
                  <LogOut className="w-4 h-4 mr-2" />Sair
                </Button>
              </SidebarFooter>
            </Sidebar>
            <main className="flex-1 flex flex-col overflow-hidden">
              <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-xl transition-colors duration-200" />
                  <h1 className="text-xl font-bold text-slate-900">MED CORPORATE</h1>
                </div>
              </header>
              <div className="flex-1 overflow-auto bg-slate-50">{children}</div>
            </main>
          </div>
          </SidebarProvider>
          );
          }

          if (isProfessionalUser) {
            // Professional Layout
            return (
              <>
              <SidebarProvider>
          <div className="min-h-screen flex w-full bg-slate-50">
            <Sidebar className="border-r border-slate-200 bg-white">
              <SidebarHeader className="border-b border-slate-100 p-6">
                    <div className="flex items-center gap-3">
                      <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
                        alt="MED Corporate" 
                        className="w-10 h-10 object-contain"
                      />
                      <div>
                        <h2 className="font-bold text-slate-900 text-lg">MED CORPORATE</h2>
                        <p className="text-xs text-slate-500">
                          {professionalClinics.length > 0 
                            ? professionalClinics.map(c => c.name).join(" • ")
                            : "Painel do Prestador"}
                        </p>
                      </div>
                    </div>
                  </SidebarHeader>

              <SidebarContent className="p-4">
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                    Navegação
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {navigation.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`hover:bg-emerald-50 hover:text-[#007066] transition-all duration-200 rounded-xl mb-1 ${
                              location.pathname === item.url
                                ? 'bg-gradient-to-r from-emerald-50 to-emerald-100 text-[#007066] shadow-sm border-l-4 border-[#007066]'
                                : 'text-slate-600'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>



                {professionalClinics.length > 0 && (
                  <SidebarGroup className="mt-6">
                    <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                      Clínicas
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                      <div className="space-y-2 px-3">
                        {professionalClinics.map((clinic) => (
                          <div key={clinic.id} className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                            <p className="text-sm font-medium text-slate-900">{clinic.name}</p>
                          </div>
                        ))}
                      </div>
                    </SidebarGroupContent>
                  </SidebarGroup>
                )}
              </SidebarContent>

              <SidebarFooter className="border-t border-slate-100 p-4">
                <button onClick={() => setShowProfessionalProfile(true)} className="w-full text-left hover:opacity-70 transition-opacity">
                  <div className="flex items-center gap-3 mb-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user?.photo_url} alt={user?.full_name} />
                      <AvatarFallback className="bg-gradient-to-r from-emerald-100 to-emerald-200 text-[#007066] font-semibold">
                        {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 text-sm truncate">
                        {user?.user_category === 'profissional_recepcao' ? `Olá, ${user?.full_name?.split(' ')[0] || "Usuário"}` : `${user?.full_name || "Usuário"}`}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                    </div>
                  </div>
                </button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full justify-start text-slate-600 hover:text-red-600 hover:border-red-200"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </Button>
              </SidebarFooter>
            </Sidebar>

            <main className="flex-1 flex flex-col overflow-hidden">
              <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-xl transition-colors duration-200" />
                    <h1 className="text-xl font-bold text-slate-900">MED CORPORATE</h1>
                </div>
              </header>

              <div className="flex-1 overflow-auto bg-slate-50">
                {children}
              </div>
            </main>
          </div>
        </SidebarProvider>

        {/* Professional Profile Modal */}
        <ProfessionalProfileModal
          open={showProfessionalProfile}
          onOpenChange={setShowProfessionalProfile}
          professional={user}
          onUpdate={() => checkAuthentication()}
        />
        </>
           );
           }

           if (isProfessionalUser) {
             return (
               <>
                 <ProfessionalProfileModal
                   open={showProfessionalProfile}
                   onOpenChange={setShowProfessionalProfile}
                   professional={user}
                   onUpdate={() => checkAuthentication()}
                 />
               </>
             );
           }

          if (isClinicUser) {
          // Clinic Layout
          return (
          <>
          <SidebarProvider>
          <div className="min-h-screen flex w-full bg-slate-50">
            <Sidebar className="border-r border-slate-200 bg-white">
              <SidebarHeader className="border-b border-slate-100 p-6">
                    <div className="flex items-center gap-3">
                      <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
                        alt="MED Corporate" 
                        className="w-10 h-10 object-contain"
                      />
                      <div>
                        <h2 className="font-bold text-slate-900 text-lg">MED CORPORATE</h2>
                        <p className="text-xs text-slate-500">
                          {clinic?.name || "Painel da Clínica"}
                        </p>
                      </div>
                    </div>
                  </SidebarHeader>

              <SidebarContent className="p-4">
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                    Navegação
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {navigation.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`hover:bg-emerald-50 hover:text-[#007066] transition-all duration-200 rounded-xl mb-1 ${
                              location.pathname === item.url
                                ? 'bg-gradient-to-r from-emerald-50 to-emerald-100 text-[#007066] shadow-sm border-l-4 border-[#007066]'
                                : 'text-slate-600'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium flex-1">{item.title}</span>
                              {item.badge && (
                                <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center font-bold animate-pulse">
                                  {item.badge}
                                </span>
                              )}
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              </SidebarContent>

              <SidebarFooter className="border-t border-slate-100 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <button onClick={() => setShowPhotoModal(true)} className="hover:opacity-70 transition-opacity">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={clinic?.photo_url} alt={clinic?.name} />
                      <AvatarFallback className="bg-gradient-to-r from-emerald-100 to-emerald-200 text-[#007066] font-semibold">
                        {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">
                      {user?.full_name || "Usuário"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full justify-start text-slate-600 hover:text-red-600 hover:border-red-200"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </Button>
              </SidebarFooter>
            </Sidebar>

            <main className="flex-1 flex flex-col overflow-hidden">
              <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-xl transition-colors duration-200" />
                    <h1 className="text-xl font-bold text-slate-900">MED CORPORATE</h1>
                </div>
              </header>

              <div className="flex-1 overflow-auto bg-slate-50">
                {children}
              </div>
            </main>
          </div>
        </SidebarProvider>

        {/* Photo Upload Modal */}
        <Dialog open={showPhotoModal} onOpenChange={setShowPhotoModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Alterar Foto</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowPhotoModal(false)}>
                  Cancelar
                </Button>
                <Button onClick={handlePhotoUpload} disabled={!photoFile || uploadingPhoto}>
                  {uploadingPhoto ? "Enviando..." : "Enviar"}
                </Button>
              </div>
            </div>
          </DialogContent>
          </Dialog>
          </>
          );
          }

          if (isSuperAdminUser || isAdminViewer) {
          // Super Admin / Admin Viewer Layout
          return (
          <>
          <SidebarProvider>
          <div className="min-h-screen flex w-full bg-slate-50">
            <Sidebar className="border-r border-slate-200 bg-white">
              <SidebarHeader className="border-b border-slate-100 p-6">
                    <div className="flex items-center gap-3">
                      <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
                        alt="MED Corporate" 
                        className="w-10 h-10 object-contain"
                      />
                      <div>
                        <h2 className="font-bold text-slate-900 text-lg">MED CORPORATE</h2>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Shield className="w-3 h-3" />
                              {isSuperAdminUser ? "Super Admin" : "Administrador"}
                            </p>
                      </div>
                    </div>
                  </SidebarHeader>

              <SidebarContent className="p-4">
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                    Navegação
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {navigation.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`hover:bg-emerald-50 hover:text-[#007066] transition-all duration-200 rounded-xl mb-1 ${
                              location.pathname === item.url
                                ? 'bg-gradient-to-r from-emerald-50 to-emerald-100 text-[#007066] shadow-sm border-l-4 border-[#007066]'
                                : 'text-slate-600'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium flex-1">{item.title}</span>
                              {item.badge && (
                                <span className="w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
                                  {item.badge}
                                </span>
                              )}
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              </SidebarContent>

              <SidebarFooter className="border-t border-slate-100 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user?.photo_url} alt={user?.full_name} />
                    <AvatarFallback className="bg-gradient-to-r from-emerald-100 to-emerald-200 text-[#007066] font-semibold">
                      {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">
                      {user?.full_name || "Usuário"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full justify-start text-slate-600 hover:text-red-600 hover:border-200"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </Button>
              </SidebarFooter>
            </Sidebar>

            <main className="flex-1 flex flex-col overflow-hidden">
              <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-xl transition-colors duration-200" />
                    <h1 className="text-xl font-bold text-slate-900">MED CORPORATE</h1>
                </div>
              </header>

              <div className="flex-1 overflow-auto bg-slate-50">
                {children}
              </div>
            </main>
          </div>
          </SidebarProvider>
          </>
          );
          }
          }

          // Fallback if no conditions are met (e.g., waiting for redirection or unhandled state)
          return null;
          }