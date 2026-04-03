/**
 * pages.config.ts - Page routing configuration
 *
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 *
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 *
 * Example with Layout (wraps all pages):
 *
 *   import __Layout from './Layout';
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import type { ComponentType, ReactNode } from "react";
import AcessoAdmin from "./pages/AcessoAdmin";
import AcessoClinica from "./pages/AcessoClinica";
import AcessoPaciente from "./pages/AcessoPaciente";
import AcessoProfissional from "./pages/AcessoProfissional";
import AcessoRecepcao from "./pages/AcessoRecepcao";
import Acompanhamentos from "./pages/Acompanhamentos";
import AdminAcompanhamentos from "./pages/AdminAcompanhamentos";
import AdminAtestados from "./pages/AdminAtestados";
import AdminClinics from "./pages/AdminClinics";
import AdminConvenios from "./pages/AdminConvenios";
import AdminHistorico from "./pages/AdminHistorico";
import AdminProcedimentos from "./pages/AdminProcedimentos";
import AdminProfissionais from "./pages/AdminProfissionais";
import AdminReceitas from "./pages/AdminReceitas";
import AdminRelatorios from "./pages/AdminRelatorios";
import AdminSettings from "./pages/AdminSettings";
import AdminUsuarios from "./pages/AdminUsuarios";
import Appointments from "./pages/Appointments";
import Atendimento from "./pages/Atendimento";
import Atendimentos from "./pages/Atendimentos";
import Atestados from "./pages/Atestados";
import CadastroPaciente from "./pages/CadastroPaciente";
import CadastroProfissionalSaude from "./pages/CadastroProfissionalSaude";
import CadastroTipo from "./pages/CadastroTipo";
import ClinicConvenios from "./pages/ClinicConvenios";
import ClinicDashboard from "./pages/ClinicDashboard";
import ClinicUsuarios from "./pages/ClinicUsuarios";
import Dashboard from "./pages/Dashboard";
import DashboardRecepcao from "./pages/DashboardRecepcao";
import Evolucoes from "./pages/Evolucoes";
import Faturamento from "./pages/Faturamento";
import Financeiro from "./pages/Financeiro";
import Home from "./pages/Home";
import ModelosAnamnese from "./pages/ModelosAnamnese";
import Pacotes from "./pages/Pacotes";
import PatientAppointments from "./pages/PatientAppointments";
import PatientAtestados from "./pages/PatientAtestados";
import PatientDashboard from "./pages/PatientDashboard";
import PatientReceitas from "./pages/PatientReceitas";
import Patients from "./pages/Patients";
import Produtos from "./pages/Produtos";
import ProfessionalAcompanhamentos from "./pages/ProfessionalAcompanhamentos";
import ProfessionalAgenda from "./pages/ProfessionalAgenda";
import ProfessionalAtendimentos from "./pages/ProfessionalAtendimentos";
import ProfessionalAtestados from "./pages/ProfessionalAtestados";
import ProfessionalClinicas from "./pages/ProfessionalClinicas";
import ProfessionalComissoes from "./pages/ProfessionalComissoes";
import ProfessionalDashboard from "./pages/ProfessionalDashboard";
import ProfessionalEvolucoes from "./pages/ProfessionalEvolucoes";
import ProfessionalModelos from "./pages/ProfessionalModelos";
import ProfessionalReceitas from "./pages/ProfessionalReceitas";
import Professionals from "./pages/Professionals";
import ProfissionalComissoes from "./pages/ProfissionalComissoes";
import Receitas from "./pages/Receitas";
import RecepPacientes from "./pages/RecepPacientes";
import RecepProdutos from "./pages/RecepProdutos";
import Recepcao from "./pages/Recepcao";
import RecepcionistaDashboard from "./pages/RecepcionistaDashboard";
import RelatorioComissoes from "./pages/RelatorioComissoes";
import Services from "./pages/Services";
import __Layout from "./Layout";

export const PAGES: Record<string, ComponentType> = {
  AcessoAdmin,
  AcessoClinica,
  AcessoPaciente,
  AcessoProfissional,
  AcessoRecepcao,
  Acompanhamentos,
  AdminAcompanhamentos,
  AdminAtestados,
  AdminClinics,
  AdminConvenios,
  AdminHistorico,
  AdminProcedimentos,
  AdminProfissionais,
  AdminReceitas,
  AdminRelatorios,
  AdminSettings,
  AdminUsuarios,
  Appointments,
  Atendimento,
  Atendimentos,
  Atestados,
  CadastroPaciente,
  CadastroProfissionalSaude,
  CadastroTipo,
  ClinicConvenios,
  ClinicDashboard,
  ClinicUsuarios,
  Dashboard,
  DashboardRecepcao,
  Evolucoes,
  Faturamento,
  Financeiro,
  Home,
  ModelosAnamnese,
  Pacotes,
  PatientAppointments,
  PatientAtestados,
  PatientDashboard,
  PatientReceitas,
  Patients,
  Produtos,
  ProfessionalAcompanhamentos,
  ProfessionalAgenda,
  ProfessionalAtendimentos,
  ProfessionalAtestados,
  ProfessionalClinicas,
  ProfessionalComissoes,
  ProfessionalDashboard,
  ProfessionalEvolucoes,
  ProfessionalModelos,
  ProfessionalReceitas,
  Professionals,
  ProfissionalComissoes,
  Receitas,
  RecepPacientes,
  RecepProdutos,
  Recepcao,
  RecepcionistaDashboard,
  RelatorioComissoes,
  Services,
};

type LayoutComponent = (props: {
  children: ReactNode;
  currentPageName: string;
}) => ReactNode;

export const pagesConfig = {
  mainPage: "AcessoAdmin" as keyof typeof PAGES,
  Pages: PAGES,
  Layout: __Layout as LayoutComponent,
};
